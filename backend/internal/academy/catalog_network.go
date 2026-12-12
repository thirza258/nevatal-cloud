package academy

// ---- Network Engineering School ----

func networkSchool() CatalogSchool {
	return CatalogSchool{
		Slug:        "network-engineering",
		Name:        "Network Engineering",
		Subject:     "TCP/IP, routing, VLANs, DNS, firewalls and VPNs",
		Description: "Design segmented enterprise networks, route between them, terminate VPNs and operate redundant gateways.",
		Icon:        "network",
		Color:       "cyan",
		Position:    5,
		Paths: []CatalogPath{
			{Slug: "network-infrastructure-engineer", Name: "Network Infrastructure Engineer", Description: "Enterprise and software-defined networking.", Difficulty: "advanced", EstimatedHours: 45, CourseSlugs: []string{"enterprise-networking", "advanced-infrastructure-networking"}},
		},
		Courses: []CatalogCourse{
			course("enterprise-networking", "Enterprise Networking", "networking", "intermediate",
				"Build reliable enterprise networks with subnets, VLANs, routing, DNS, proxies and redundant gateways.",
				26, []string{
					"OSI and TCP/IP models", "IPv4 and IPv6", "Subnetting and CIDR", "Static and dynamic routing",
					"OSPF fundamentals", "BGP fundamentals", "VLANs", "Trunking", "LACP",
					"Spanning Tree Protocol", "DHCP", "DNS", "NAT", "Reverse proxies",
					"Load balancing", "HAProxy", "Nginx", "VRRP and Keepalived",
				}).withLabs(
				lab("lab-enterprise-network", "Build a Segmented Enterprise Network", "Separate tenants with VLANs, routing and policy.",
					"Configure a VLAN-aware network plan, enable routing and expose only HTTPS to the outside.",
					"network", "networking",
					fileTask("vlan-plan", "Write the VLAN network plan", "`/etc/netplan/10-enterprise.yaml` must contain `vlans`.", "/etc/netplan/10-enterprise.yaml", "vlans", "Netplan declares VLAN interfaces under `vlans:`."),
					state("routing", "Enable inter-VLAN routing", "IPv4 forwarding must be enabled.", map[string]any{"type": "sysctl", "key": "net.ipv4.ip_forward", "value": "1"}, "`sudo sysctl -w net.ipv4.ip_forward=1`"),
					state("https", "Expose HTTPS", "Allow TCP 443 through the firewall.", map[string]any{"type": "firewall", "port": "443", "action": "allow"}, "`sudo ufw allow 443/tcp`"),
				).withHints("Design the subnets before writing the netplan file."),
			),
			course("advanced-infrastructure-networking", "Advanced Infrastructure Networking", "networking", "advanced",
				"Apply overlay networking, VPNs, zero trust and traffic analysis to infrastructure platforms.",
				24, []string{
					"Software-defined networking", "VXLAN", "EVPN fundamentals", "WireGuard", "IPsec",
					"Site-to-site VPN", "Zero Trust Network Access", "Firewall architectures", "Network segmentation",
					"Traffic analysis", "DDoS mitigation fundamentals", "Cloudflare Tunnel",
					"Private network connectivity", "IPv6 deployment",
				}).withPrereqs("enterprise-networking").withLabs(
				lab("lab-site-to-site-vpn", "Configure a Site-to-Site VPN", "Connect two sites with WireGuard.",
					"Write a WireGuard peer configuration and allow the VPN port.",
					"network", "networking",
					fileTask("wireguard-config", "Write the WireGuard configuration", "`/etc/wireguard/wg0.conf` must contain `PrivateKey`.", "/etc/wireguard/wg0.conf", "PrivateKey", "Generate keys with wg genkey and wg pubkey."),
					state("vpn-port", "Allow WireGuard", "Allow UDP 51820 through the firewall.", map[string]any{"type": "firewall", "port": "51820", "action": "allow"}, "`sudo ufw allow 51820/udp`"),
					fileTask("zero-trust", "Document zero trust", "`/root/zero-trust.md` must contain `mTLS`.", "/root/zero-trust.md", "mTLS", "Mutual TLS authenticates both ends of a connection."),
				),
			),
		},
	}
}
