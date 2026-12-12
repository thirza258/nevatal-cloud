package handler

import (
	"bufio"
	"context"
	"crypto/sha1"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// This file implements the academy WebSocket terminal gateway. It is a
// deliberately small RFC 6455 server (text frames only, no extensions) so the
// control plane does not need an extra dependency. The gateway authenticates
// every connection with a short-lived, session-scoped HMAC token and delegates
// execution to the lab provisioner; it never opens a host shell.

const wsGUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

const (
	wsOpContinuation = 0x0
	wsOpText         = 0x1
	wsOpBinary       = 0x2
	wsOpClose        = 0x8
	wsOpPing         = 0x9
	wsOpPong         = 0xA
)

type wsConn struct {
	conn net.Conn
	br   *bufio.Reader
}

func wsAcceptKey(key string) string {
	sum := sha1.Sum([]byte(key + wsGUID))
	return base64.StdEncoding.EncodeToString(sum[:])
}

func headerHasToken(header, token string) bool {
	for _, part := range strings.Split(header, ",") {
		if strings.EqualFold(strings.TrimSpace(part), token) {
			return true
		}
	}
	return false
}

func upgradeWebSocket(c *gin.Context, protocol string) (*wsConn, error) {
	if !headerHasToken(c.GetHeader("Connection"), "upgrade") || !strings.EqualFold(c.GetHeader("Upgrade"), "websocket") {
		return nil, errors.New("not a websocket upgrade")
	}
	if c.GetHeader("Sec-WebSocket-Version") != "13" {
		return nil, errors.New("unsupported websocket version")
	}
	key := strings.TrimSpace(c.GetHeader("Sec-WebSocket-Key"))
	if key == "" {
		return nil, errors.New("missing websocket key")
	}
	hijacker, ok := c.Writer.(http.Hijacker)
	if !ok {
		return nil, errors.New("websocket not supported by this listener")
	}
	conn, rw, err := hijacker.Hijack()
	if err != nil {
		return nil, err
	}
	response := "HTTP/1.1 101 Switching Protocols\r\n" +
		"Upgrade: websocket\r\n" +
		"Connection: Upgrade\r\n" +
		"Sec-WebSocket-Accept: " + wsAcceptKey(key) + "\r\n"
	if protocol != "" {
		response += "Sec-WebSocket-Protocol: " + protocol + "\r\n"
	}
	response += "\r\n"
	if _, err := rw.WriteString(response); err != nil {
		conn.Close()
		return nil, err
	}
	if err := rw.Flush(); err != nil {
		conn.Close()
		return nil, err
	}
	return &wsConn{conn: conn, br: rw.Reader}, nil
}

func (w *wsConn) Close() error { return w.conn.Close() }

// readMessage returns the next complete text/binary message. Control frames
// are handled inline. Client frames must be masked (RFC 6455 §5.1).
func (w *wsConn) readMessage(maxBytes int64) (byte, []byte, error) {
	var message []byte
	var messageOpcode byte
	for {
		var header [2]byte
		if _, err := io.ReadFull(w.br, header[:]); err != nil {
			return 0, nil, err
		}
		fin := header[0]&0x80 != 0
		opcode := header[0] & 0x0F
		masked := header[1]&0x80 != 0
		length := int64(header[1] & 0x7F)
		switch length {
		case 126:
			var ext [2]byte
			if _, err := io.ReadFull(w.br, ext[:]); err != nil {
				return 0, nil, err
			}
			length = int64(binary.BigEndian.Uint16(ext[:]))
		case 127:
			var ext [8]byte
			if _, err := io.ReadFull(w.br, ext[:]); err != nil {
				return 0, nil, err
			}
			length = int64(binary.BigEndian.Uint64(ext[:]))
		}
		if length < 0 || length > maxBytes {
			return 0, nil, errors.New("websocket frame too large")
		}
		if !masked {
			return 0, nil, errors.New("client websocket frames must be masked")
		}
		var mask [4]byte
		if _, err := io.ReadFull(w.br, mask[:]); err != nil {
			return 0, nil, err
		}
		payload := make([]byte, length)
		if _, err := io.ReadFull(w.br, payload); err != nil {
			return 0, nil, err
		}
		for i := range payload {
			payload[i] ^= mask[i%4]
		}
		switch opcode {
		case wsOpPing:
			_ = w.writeFrame(wsOpPong, payload)
			continue
		case wsOpPong:
			continue
		case wsOpClose:
			_ = w.writeFrame(wsOpClose, payload)
			return 0, nil, io.EOF
		case wsOpContinuation:
			if messageOpcode == 0 {
				return 0, nil, errors.New("unexpected continuation frame")
			}
			message = append(message, payload...)
			if int64(len(message)) > maxBytes {
				return 0, nil, errors.New("websocket message too large")
			}
			if fin {
				return messageOpcode, message, nil
			}
		case wsOpText, wsOpBinary:
			if messageOpcode != 0 {
				return 0, nil, errors.New("nested websocket data frame")
			}
			messageOpcode = opcode
			message = append(message, payload...)
			if fin {
				return messageOpcode, message, nil
			}
		default:
			return 0, nil, fmt.Errorf("unsupported websocket opcode %d", opcode)
		}
	}
}

func (w *wsConn) writeFrame(opcode byte, payload []byte) error {
	header := []byte{0x80 | opcode}
	length := len(payload)
	switch {
	case length < 126:
		header = append(header, byte(length))
	case length <= 0xFFFF:
		header = append(header, 126, byte(length>>8), byte(length))
	default:
		header = append(header, 127, 0, 0, 0, 0, byte(length>>24), byte(length>>16), byte(length>>8), byte(length))
	}
	if err := w.conn.SetWriteDeadline(time.Now().Add(10 * time.Second)); err != nil {
		return err
	}
	if _, err := w.conn.Write(header); err != nil {
		return err
	}
	if length > 0 {
		if _, err := w.conn.Write(payload); err != nil {
			return err
		}
	}
	return nil
}

func (w *wsConn) writeJSON(value any) error {
	payload, err := json.Marshal(value)
	if err != nil {
		return err
	}
	return w.writeFrame(wsOpText, payload)
}

func (h *AcademyHandler) terminalOriginAllowed(c *gin.Context) bool {
	origin := strings.TrimSpace(c.GetHeader("Origin"))
	if origin == "" {
		return true
	}
	parsed, err := url.Parse(origin)
	if err != nil {
		return false
	}
	if strings.EqualFold(parsed.Host, c.Request.Host) {
		return true
	}
	for _, allowed := range h.cfg.CORSAllowedOrigins {
		if allowed == "*" {
			return true
		}
		if strings.EqualFold(strings.TrimRight(allowed, "/"), strings.TrimRight(origin, "/")) {
			return true
		}
	}
	return false
}

type terminalSocketMessage struct {
	Type string `json:"type"`
	Data string `json:"data"`
}

// terminalCredential extracts the session token from the WebSocket
// subprotocol header ("nevatal.tty", "<token>") so bearer credentials never
// appear in URLs or access logs. A query-string token is accepted for simple
// clients but is deprecated.
func terminalCredential(c *gin.Context) (string, string) {
	protocols := strings.Split(c.GetHeader("Sec-WebSocket-Protocol"), ",")
	token := ""
	selected := ""
	for _, raw := range protocols {
		protocol := strings.TrimSpace(raw)
		switch {
		case protocol == "":
			continue
		case protocol == "nevatal.tty":
			selected = protocol
		case strings.Contains(protocol, ".") && token == "":
			token = protocol
		}
	}
	if token == "" {
		token = c.Query("token")
		if token != "" {
			selected = ""
		}
	}
	return token, selected
}

// TerminalWebSocket is GET /academy/labs/sessions/:id/terminal/ws.
// The connection authenticates with the one-time token returned by
// GET /academy/labs/sessions/:id/terminal. The token is bound to the session,
// user and expiry and is compared to a stored HMAC digest.
func (h *AcademyHandler) TerminalWebSocket(c *gin.Context) {
	if !h.terminalOriginAllowed(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": gin.H{"code": "ORIGIN_FORBIDDEN", "message": "WebSocket origin is not allowed"}})
		return
	}
	sessionID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{"code": "BAD_REQUEST", "message": "invalid session id"}})
		return
	}
	token, selectedProtocol := terminalCredential(c)
	if token == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": gin.H{"code": "TERMINAL_FORBIDDEN", "message": "terminal token is required"}})
		return
	}
	session, err := h.labs.AuthorizeTerminalByToken(c.Request.Context(), sessionID, token)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": gin.H{"code": "TERMINAL_FORBIDDEN", "message": err.Error()}})
		return
	}
	ws, err := upgradeWebSocket(c, selectedProtocol)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{"code": "WEBSOCKET_UPGRADE_FAILED", "message": err.Error()}})
		return
	}
	defer ws.Close()
	kind := "simulation"
	if session.Provider == "proxmox" {
		kind = "guest_agent"
	}
	_ = ws.writeJSON(map[string]any{
		"type": "connected", "session_id": session.ID.String(), "provider": session.Provider,
		"kind": kind, "message": "Academy lab terminal connected. Commands affect only this isolated lab environment.",
	})
	_ = ws.conn.SetReadDeadline(time.Now().Add(15 * time.Minute))
	for {
		opcode, payload, err := ws.readMessage(64 * 1024)
		if err != nil {
			return
		}
		if opcode != wsOpText {
			continue
		}
		_ = ws.conn.SetReadDeadline(time.Now().Add(15 * time.Minute))
		var message terminalSocketMessage
		if err := json.Unmarshal(payload, &message); err != nil {
			_ = ws.writeJSON(map[string]any{"type": "error", "message": "invalid terminal message"})
			continue
		}
		switch message.Type {
		case "cmd", "input":
			command := strings.TrimSpace(message.Data)
			if command == "" {
				continue
			}
			if len(command) > h.cfg.AcademyMaxTerminalLine {
				_ = ws.writeJSON(map[string]any{"type": "error", "message": "command too long"})
				continue
			}
			ctx, cancel := context.WithTimeout(context.Background(), 40*time.Second)
			output, err := h.labs.Terminal(ctx, session.UserID, sessionID, command)
			cancel()
			if err != nil {
				_ = ws.writeJSON(map[string]any{"type": "error", "message": err.Error()})
				continue
			}
			_ = ws.writeJSON(map[string]any{"type": "output", "data": output})
		case "ping":
			_ = ws.writeJSON(map[string]any{"type": "pong"})
		case "close":
			return
		default:
			_ = ws.writeJSON(map[string]any{"type": "error", "message": "unknown terminal message type"})
		}
	}
}
