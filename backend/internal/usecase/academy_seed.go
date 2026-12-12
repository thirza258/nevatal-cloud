package usecase

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"strconv"
	"strings"

	"github.com/google/uuid"
	"github.com/nevatal/cloud/internal/academy"
	"github.com/nevatal/cloud/internal/models"
	"github.com/nevatal/cloud/internal/repository"
)

// seedCatalog installs the catalog idempotently. Existing learner progress is
// never touched: definitions are matched by slug and only descriptive fields
// are refreshed.
func (s *AcademyUsecase) seedCatalog(ctx context.Context, catalog academy.CatalogData) error {
	schools := map[string]models.AcademySchool{}
	courses := map[string]models.Course{}

	// 1. Schools.
	for _, def := range catalog.Schools {
		school, err := s.repo.GetSchoolBySlug(ctx, def.Slug)
		if err != nil {
			if !errors.Is(err, repository.ErrNotFound) {
				return err
			}
			school = &models.AcademySchool{
				Slug: def.Slug, Name: def.Name, Subject: def.Subject, Description: def.Description,
				Icon: def.Icon, Color: def.Color, Position: def.Position, Published: true,
			}
			if err := s.repo.CreateSchool(ctx, school); err != nil {
				return fmt.Errorf("seed school %s: %w", def.Slug, err)
			}
		} else {
			school.Name = def.Name
			school.Subject = def.Subject
			school.Description = def.Description
			school.Icon = def.Icon
			school.Color = def.Color
			school.Position = def.Position
			if err := s.repo.UpdateSchool(ctx, school); err != nil {
				return err
			}
		}
		schools[def.Slug] = *school
	}

	// 2. Courses.
	for _, def := range catalog.Schools {
		school := schools[def.Slug]
		for i, cdef := range def.Courses {
			course, err := s.repo.GetCourseBySlug(ctx, cdef.Slug)
			if err != nil {
				if !errors.Is(err, repository.ErrNotFound) {
					return err
				}
				course = &models.Course{
					SchoolID: school.ID, Slug: cdef.Slug, Title: cdef.Title,
					Summary: cdef.Summary, Description: cdef.Summary,
					Difficulty: cdef.Difficulty, Technology: cdef.Technology,
					EstimatedHours: cdef.EstimatedHours, Practical: len(cdef.Labs) > 0,
					Capstone: cdef.Capstone, Published: true, Position: i + 1,
				}
				if err := s.repo.CreateCourse(ctx, course); err != nil {
					return fmt.Errorf("seed course %s: %w", cdef.Slug, err)
				}
			} else {
				course.SchoolID = school.ID
				course.Title = cdef.Title
				course.Summary = cdef.Summary
				course.Description = cdef.Summary
				course.Difficulty = cdef.Difficulty
				course.Technology = cdef.Technology
				course.EstimatedHours = cdef.EstimatedHours
				course.Practical = len(cdef.Labs) > 0
				course.Capstone = cdef.Capstone
				if course.Position == 0 {
					course.Position = i + 1
				}
				if err := s.repo.UpdateCourse(ctx, course); err != nil {
					return err
				}
			}
			courses[cdef.Slug] = *course
		}
	}

	// 3. Learning paths and course placement.
	for _, def := range catalog.Schools {
		school := schools[def.Slug]
		for i, pdef := range def.Paths {
			path, err := s.repo.GetLearningPath(ctx, pdef.Slug)
			if err != nil {
				if !errors.Is(err, repository.ErrNotFound) {
					return err
				}
				path = &models.LearningPath{
					SchoolID: school.ID, Slug: pdef.Slug, Name: pdef.Name,
					Description: pdef.Description, Difficulty: pdef.Difficulty,
					EstimatedHours: pdef.EstimatedHours, Position: i + 1, Published: true,
				}
				if err := s.repo.CreateLearningPath(ctx, path); err != nil {
					return fmt.Errorf("seed path %s: %w", pdef.Slug, err)
				}
			} else {
				path.SchoolID = school.ID
				path.Name = pdef.Name
				path.Description = pdef.Description
				path.Difficulty = pdef.Difficulty
				path.EstimatedHours = pdef.EstimatedHours
				path.Position = i + 1
				if err := s.repo.UpdateLearningPath(ctx, path); err != nil {
					return err
				}
			}
			for _, courseSlug := range pdef.CourseSlugs {
				course, ok := courses[courseSlug]
				if !ok {
					continue
				}
				if course.LearningPathID == nil {
					pathID := path.ID
					course.LearningPathID = &pathID
					if err := s.repo.UpdateCourse(ctx, &course); err != nil {
						return err
					}
					courses[courseSlug] = course
				}
			}
		}
	}

	// 4. Modules, lessons, blocks, labs and tasks.
	for _, def := range catalog.Schools {
		for _, cdef := range def.Courses {
			course := courses[cdef.Slug]
			if err := s.seedCourseContent(ctx, course, cdef, def.Slug); err != nil {
				return fmt.Errorf("seed content %s: %w", cdef.Slug, err)
			}
		}
	}

	// 5. Prerequisites (after every course exists).
	for _, def := range catalog.Schools {
		for _, cdef := range def.Courses {
			course := courses[cdef.Slug]
			existing, _ := s.repo.ListPrerequisites(ctx, course.ID)
			has := map[uuid.UUID]bool{}
			for _, item := range existing {
				has[item.PrerequisiteCourseID] = true
			}
			for _, prereqSlug := range cdef.Prerequisites {
				prereq, ok := courses[prereqSlug]
				if !ok || has[prereq.ID] || prereq.ID == course.ID {
					continue
				}
				if err := s.repo.AddPrerequisite(ctx, &models.CoursePrerequisite{
					CourseID: course.ID, PrerequisiteCourseID: prereq.ID,
				}); err != nil {
					return err
				}
			}
		}
	}

	// 6. Assessments.
	for _, def := range catalog.Schools {
		for _, cdef := range def.Courses {
			course := courses[cdef.Slug]
			if err := s.seedAssessments(ctx, course, cdef); err != nil {
				return fmt.Errorf("seed assessment %s: %w", cdef.Slug, err)
			}
		}
	}

	// 7. Certifications.
	for _, certDef := range academy.Certifications() {
		cert, err := s.repo.GetCertification(ctx, certDef.Slug)
		raw, _ := json.Marshal(certDef.Requirements)
		if err != nil {
			if !errors.Is(err, repository.ErrNotFound) {
				return err
			}
			cert = &models.Certification{
				Slug: certDef.Slug, Name: certDef.Name, Level: certDef.Level,
				Description: certDef.Description, Requirements: string(raw), Published: true,
			}
			if err := s.repo.CreateCertification(ctx, cert); err != nil {
				return fmt.Errorf("seed certification %s: %w", certDef.Slug, err)
			}
		} else {
			cert.Name = certDef.Name
			cert.Level = certDef.Level
			cert.Description = certDef.Description
			cert.Requirements = string(raw)
			if err := s.repo.UpdateCertification(ctx, cert); err != nil {
				return err
			}
		}
	}

	log.Printf("Academy catalog ready: %d schools, %d courses", len(schools), len(courses))
	return nil
}

func (s *AcademyUsecase) seedCourseContent(ctx context.Context, course models.Course, def academy.CatalogCourse, schoolSlug string) error {
	existingModules, err := s.repo.ListModules(ctx, course.ID)
	if err != nil {
		return err
	}
	moduleByTitle := map[string]models.CourseModule{}
	for _, m := range existingModules {
		moduleByTitle[m.Title] = m
	}
	existingLessons, err := s.repo.ListLessonsByCourse(ctx, course.ID)
	if err != nil {
		return err
	}
	lessonBySlug := map[string]models.Lesson{}
	for _, l := range existingLessons {
		lessonBySlug[l.Slug] = l
	}
	claimedLessons := map[uuid.UUID]bool{}
	minutes := 15
	if len(def.Modules) > 0 && def.EstimatedHours > 0 {
		minutes = int(def.EstimatedHours * 60 / float64(len(def.Modules)))
		if minutes < 5 {
			minutes = 5
		}
	}
	lessonByModule := map[uuid.UUID]models.Lesson{}
	for i, moduleTitle := range def.Modules {
		module, ok := moduleByTitle[moduleTitle]
		if !ok {
			module = models.CourseModule{
				CourseID: course.ID, Title: moduleTitle,
				Summary:  "Production-oriented study of " + strings.ToLower(moduleTitle) + ".",
				Position: i + 1, Published: true,
			}
			if err := s.repo.CreateModule(ctx, &module); err != nil {
				return err
			}
			moduleByTitle[moduleTitle] = module
		} else {
			module.Position = i + 1
			if module.Summary == "" {
				module.Summary = "Production-oriented study of " + strings.ToLower(moduleTitle) + "."
			}
			if err := s.repo.UpdateModule(ctx, &module); err != nil {
				return err
			}
		}
		baseSlug := slugify(moduleTitle)
		slug := baseSlug
		lesson, found := models.Lesson{}, false
		for suffix := 1; ; suffix++ {
			candidate := baseSlug
			if suffix > 1 {
				candidate = fmt.Sprintf("%s-%d", baseSlug, suffix)
			}
			existing, exists := lessonBySlug[candidate]
			if exists && !claimedLessons[existing.ID] {
				slug = candidate
				lesson = existing
				found = true
				break
			}
			if !exists {
				slug = candidate
				break
			}
		}
		if !found {
			lesson = models.Lesson{
				CourseID: course.ID, ModuleID: module.ID, Slug: slug, Title: moduleTitle,
				Summary:          "Learn " + strings.ToLower(moduleTitle) + " with production practices and verification.",
				EstimatedMinutes: minutes, Position: i + 1, ContentType: "lesson", Published: true,
			}
			if err := s.repo.CreateLesson(ctx, &lesson); err != nil {
				return err
			}
			lessonBySlug[slug] = lesson
		} else {
			lesson.ModuleID = module.ID
			lesson.Title = moduleTitle
			lesson.Position = i + 1
			lesson.EstimatedMinutes = minutes
			if err := s.repo.UpdateLesson(ctx, &lesson); err != nil {
				return err
			}
		}
		claimedLessons[lesson.ID] = true
		lessonByModule[module.ID] = lesson

		fullLesson, err := s.repo.GetLesson(ctx, lesson.ID)
		if err == nil && len(fullLesson.Blocks) == 0 {
			blocks := lessonBlocks(course, moduleTitle, def.Technology, len(def.Labs) > 0)
			for _, block := range blocks {
				block.LessonID = lesson.ID
				if err := s.repo.CreateContentBlock(ctx, &block); err != nil {
					return err
				}
			}
		}
	}

	// Laboratories.
	existingLabs, _, err := s.repo.ListLabs(ctx, repository.LabFilter{CourseID: &course.ID, Limit: 200})
	if err != nil {
		return err
	}
	labsBySlug := map[string]models.LabDefinition{}
	for _, l := range existingLabs {
		labsBySlug[l.Slug] = l
	}
	for i, ldef := range def.Labs {
		provider := "simulation"
		template := ldef.Template
		if s.cfg.AcademyUsesProxmox() && ldef.Mode != models.AcademyModeSharedSimulation {
			provider = "proxmox"
			template = strconv.Itoa(s.cfg.AcademyTemplateVMID)
		}
		hintsJSON, _ := json.Marshal(ldef.Hints)
		gradingJSON, _ := json.Marshal(map[string]any{"pass_score": 70, "accept_alternative_implementations": true})
		labModel, ok := labsBySlug[ldef.Slug]
		if !ok {
			labModel = models.LabDefinition{
				CourseID: &course.ID, SchoolSlug: firstNonEmptyString(courseSchoolSlug(course), schoolSlug), Slug: ldef.Slug,
				Title: ldef.Title, Summary: ldef.Summary, Description: ldef.Instructions,
				Difficulty: course.Difficulty, LabType: ldef.LabType, Environment: ldef.Environment,
				Provider: provider, Mode: ldef.Mode, Template: template,
				CPU: ldef.CPU, MemoryMB: ldef.MemoryMB, DiskGB: ldef.DiskGB,
				DurationMinutes: ldef.DurationMinutes, IdleTimeoutMinutes: ldef.IdleTimeoutMinutes,
				Instructions: ldef.Instructions, Hints: string(hintsJSON), GradingRules: string(gradingJSON),
				InitScript: ldef.InitScript, NetworkPolicy: "lab-isolated", Published: true, Position: i + 1,
			}
			if err := s.repo.CreateLab(ctx, &labModel); err != nil {
				return err
			}
		} else {
			labModel.Title = ldef.Title
			labModel.Summary = ldef.Summary
			labModel.Description = ldef.Instructions
			labModel.LabType = ldef.LabType
			labModel.Environment = ldef.Environment
			labModel.Mode = ldef.Mode
			labModel.Provider = provider
			labModel.Template = template
			labModel.CPU = ldef.CPU
			labModel.MemoryMB = ldef.MemoryMB
			labModel.DiskGB = ldef.DiskGB
			labModel.DurationMinutes = ldef.DurationMinutes
			labModel.IdleTimeoutMinutes = ldef.IdleTimeoutMinutes
			labModel.Instructions = ldef.Instructions
			labModel.Hints = string(hintsJSON)
			labModel.GradingRules = string(gradingJSON)
			labModel.InitScript = ldef.InitScript
			labModel.Position = i + 1
			if err := s.repo.UpdateLab(ctx, &labModel); err != nil {
				return err
			}
		}
		labsBySlug[ldef.Slug] = labModel
		if err := s.seedLabTasks(ctx, labModel, ldef); err != nil {
			return err
		}
		// Attach the lab to the lesson at the same ordinal, or the last one.
		if i < len(def.Modules) {
			module := moduleByTitle[def.Modules[i]]
			if lesson, ok := lessonByModule[module.ID]; ok {
				lesson.LabDefinitionID = &labModel.ID
				if err := s.repo.UpdateLesson(ctx, &lesson); err != nil {
					return err
				}
			}
		}
	}
	return nil
}

func (s *AcademyUsecase) seedLabTasks(ctx context.Context, lab models.LabDefinition, def academy.CatalogLab) error {
	fullLab, err := s.repo.GetLab(ctx, lab.ID)
	if err != nil {
		return err
	}
	existing := map[string]models.LabTask{}
	for _, task := range fullLab.Tasks {
		existing[task.Slug] = task
	}
	for i, tdef := range def.Tasks {
		raw, _ := json.Marshal(tdef.Expected)
		task, ok := existing[tdef.Slug]
		if !ok {
			task = models.LabTask{
				LabDefinitionID: lab.ID, Slug: tdef.Slug, Title: tdef.Title,
				Instructions: tdef.Instructions, VerificationType: tdef.VerificationType,
				Expected: string(raw), Points: tdef.Points, Position: i + 1, Hint: tdef.Hint,
			}
			if err := s.repo.CreateLabTask(ctx, &task); err != nil {
				return err
			}
			continue
		}
		task.Title = tdef.Title
		task.Instructions = tdef.Instructions
		task.VerificationType = tdef.VerificationType
		task.Expected = string(raw)
		task.Points = tdef.Points
		task.Position = i + 1
		task.Hint = tdef.Hint
		if err := s.repo.UpdateLabTask(ctx, &task); err != nil {
			return err
		}
	}
	return nil
}

func (s *AcademyUsecase) seedAssessments(ctx context.Context, course models.Course, def academy.CatalogCourse) error {
	assessments, err := s.repo.ListAssessmentsByCourse(ctx, course.ID)
	if err != nil {
		return err
	}
	quizTitle := course.Title + " — Knowledge Assessment"
	var quiz *models.Assessment
	var practical *models.Assessment
	for i := range assessments {
		if assessments[i].Practical {
			practical = &assessments[i]
		} else {
			quiz = &assessments[i]
		}
	}
	if quiz == nil {
		quiz = &models.Assessment{
			CourseID: &course.ID, Title: quizTitle,
			Description:    "Validate the core concepts of " + course.Title + ".",
			AssessmentType: "quiz", PassScore: 70, Practical: false, Published: true,
		}
		if err := s.repo.CreateAssessment(ctx, quiz); err != nil {
			return err
		}
	}
	if len(quiz.Questions) == 0 {
		bank := academy.QuestionBank()[def.Technology]
		if len(bank) == 0 {
			bank = academy.QuestionBank()["linux"]
		}
		for i, q := range bank {
			if i >= 4 {
				break
			}
			options, _ := json.Marshal(q.Options)
			correct, _ := json.Marshal([]string{strconv.Itoa(q.Correct)})
			question := &models.AssessmentQuestion{
				AssessmentID: quiz.ID, QuestionType: "single_choice", Prompt: q.Prompt,
				Options: string(options), CorrectAnswer: string(correct),
				Explanation: q.Explanation, Points: 10, Position: i + 1,
			}
			if err := s.repo.CreateAssessmentQuestion(ctx, question); err != nil {
				return err
			}
		}
	}
	if len(def.Labs) == 0 {
		return nil
	}
	labs, _, err := s.repo.ListLabs(ctx, repository.LabFilter{CourseID: &course.ID, Limit: 100})
	if err != nil {
		return err
	}
	if len(labs) == 0 {
		return nil
	}
	practicalLab := labs[0]
	if practical == nil {
		practical = &models.Assessment{
			CourseID: &course.ID, LabDefinitionID: &practicalLab.ID,
			Title:          course.Title + " — Practical Examination",
			Description:    "Pass the practical laboratory to demonstrate applied competency.",
			AssessmentType: "practical", PassScore: 70, Practical: true, Published: true,
		}
		if err := s.repo.CreateAssessment(ctx, practical); err != nil {
			return err
		}
	} else if practical.LabDefinitionID == nil || *practical.LabDefinitionID != practicalLab.ID {
		practical.LabDefinitionID = &practicalLab.ID
		if err := s.repo.UpdateAssessment(ctx, practical); err != nil {
			return err
		}
	}
	return nil
}

func courseSchoolSlug(course models.Course) string {
	if course.School != nil {
		return course.School.Slug
	}
	return ""
}

func firstNonEmptyString(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return ""
}

func lessonBlocks(course models.Course, topic, technology string, hasLab bool) []models.LessonContentBlock {
	overview := fmt.Sprintf("## %s\n\nThis lesson is part of **%s** and covers **%s** at a production standard.\n\n### What you will learn\n\n- The mental model behind %s.\n- The operational commands and failure modes.\n- How to verify the result instead of assuming it worked.\n\n### Production notes\n\n- Prefer reversible changes and verify before restarting a service.\n- Record the baseline so a rollback is possible.\n- Never test destructive commands outside your isolated academy lab.\n", topic, course.Title, topic, strings.ToLower(topic))
	commands := exampleCommands(technology, topic)
	checkpoint := fmt.Sprintf("### Checkpoint\n\nBefore moving on, explain in your own words:\n\n1. What failure this configuration prevents.\n2. The read-only command that proves the current state.\n3. What you would roll back first if the change caused an outage.\n\n%s", map[bool]string{
		true:  "Open the attached laboratory and verify the concept against a real task.",
		false: "Continue to the next module, then apply the concept in a related laboratory.",
	}[hasLab])
	return []models.LessonContentBlock{
		{BlockType: "markdown", Title: "Lesson", Body: overview, Position: 1},
		{BlockType: "commands", Title: "Command reference", Body: commands, Language: "bash", Position: 2},
		{BlockType: "markdown", Title: "Knowledge check", Body: checkpoint, Position: 3},
	}
}

func exampleCommands(technology, topic string) string {
	switch technology {
	case "proxmox", "cloud":
		return "# Inspect cluster state\npvesh get /nodes --output-format json\n\n# Inspect VM inventory\nqm list\n\n# Inspect storage\npvesm status"
	case "docker", "ai":
		return "# Inspect running containers\ndocker ps --format 'table {{.Names}}\\t{{.Status}}\\t{{.Ports}}'\n\n# Inspect a container's logs\ndocker logs --tail 50 <name>"
	case "kubernetes", "platform":
		return "# Inspect workloads\nkubectl get pods,deployments,services -A\n\n# Inspect a failing pod\nkubectl describe pod <name> -n <namespace>"
	case "networking":
		return "# Inspect addresses and routes\nip -br addr\nip route\n\n# Inspect listening sockets\nss -tulpn"
	case "storage":
		return "# Inspect pool health\nzpool status\n\n# Inspect datasets and space\nzfs list"
	case "database":
		return "# Inspect sessions and activity\npsql -c \"SELECT pid, state, wait_event FROM pg_stat_activity;\"\n\n# Inspect replication\npsql -c \"SELECT * FROM pg_stat_replication;\""
	case "security":
		return "# Inspect firewall and audit state\nufw status verbose\nsudo auditctl -l\n\n# Inspect authentication failures\njournalctl -u ssh --no-pager | tail -n 30"
	case "observability", "sre":
		return "# Inspect monitoring services\nsystemctl is-active prometheus grafana-server\n\n# Validate alert rules\npromtool check rules /etc/prometheus/alert.rules.yml"
	case "cicd":
		return "# Inspect a workflow locally\ncat .github/workflows/ci.yml\n\n# Validate the container build\ndocker build -t app:test ."
	case "iac", "automation":
		return "# Preview changes\nterraform plan\n\n# Verify idempotency\nansible-playbook -i inventory playbook.yml --check"
	case "backup":
		return "# Inspect backup server state\nproxmox-backup-manager datastore list\n\n# List snapshots\nproxmox-backup-client list --repository <repo>"
	case "baremetal":
		return "# Inspect hardware out-of-band\nipmitool chassis status\n\n# Inspect firmware inventory\nipmitool fru print"
	default:
		return "# Inspect the unit and its logs\nsystemctl status <service>\njournalctl -u <service> --no-pager | tail -n 50\n\n# Inspect identity and permissions\nid\nsudo -l"
	}
}
