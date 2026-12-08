"""
Generate comprehensive Word document explaining the SDLC Framework
"""
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
import os

def add_heading(doc, text, level=1):
    """Add a heading with custom formatting"""
    heading = doc.add_heading(text, level=level)
    heading.alignment = WD_ALIGN_PARAGRAPH.LEFT
    return heading

def add_paragraph(doc, text, bold=False, italic=False):
    """Add a paragraph with optional formatting"""
    para = doc.add_paragraph(text)
    if bold or italic:
        run = para.runs[0]
        run.bold = bold
        run.italic = italic
    return para

def add_file_section(doc, file_path, description, purpose, key_features=None):
    """Add a formatted section for a file"""
    # File path as heading
    para = doc.add_paragraph()
    run = para.add_run(f"📄 {file_path}")
    run.bold = True
    run.font.size = Pt(12)
    run.font.color.rgb = RGBColor(0, 102, 204)

    # Description
    doc.add_paragraph(f"Description: {description}")

    # Purpose
    para = doc.add_paragraph()
    run = para.add_run("Purpose: ")
    run.bold = True
    para.add_run(purpose)

    # Key features
    if key_features:
        para = doc.add_paragraph()
        run = para.add_run("Key Features:")
        run.bold = True
        for feature in key_features:
            doc.add_paragraph(feature, style='List Bullet')

    doc.add_paragraph()  # Spacer

def main():
    # Create document
    doc = Document()

    # Title page
    title = doc.add_heading('AI-Powered SDLC Framework', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    subtitle = doc.add_paragraph('Complete File Structure and Working Documentation')
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle.runs[0].bold = True
    subtitle.runs[0].font.size = Pt(14)

    doc.add_paragraph()
    author = doc.add_paragraph('Generated for: EPAM Capstone Project')
    author.alignment = WD_ALIGN_PARAGRAPH.CENTER
    author = doc.add_paragraph('Author: Mayur Jain')
    author.alignment = WD_ALIGN_PARAGRAPH.CENTER

    doc.add_page_break()

    # Table of Contents
    add_heading(doc, '📑 Table of Contents', 1)
    toc_items = [
        '1. Overview',
        '2. Configuration Files',
        '3. Claude Agents',
        '4. Claude Skills',
        '5. Claude Rules',
        '6. Claude Commands',
        '7. Python Implementation (dev/)',
        '8. Test Automation (test-automation/)',
        '9. SDLC Documentation Files',
        '10. MCP Integration',
        '11. Workflow Summary'
    ]
    for item in toc_items:
        doc.add_paragraph(item, style='List Bullet')

    doc.add_page_break()

    # 1. OVERVIEW
    add_heading(doc, '1. Overview', 1)
    add_heading(doc, '1.1 What is This Framework?', 2)
    doc.add_paragraph(
        'This is an AI-powered Software Development Life Cycle (SDLC) framework that uses '
        'Claude Code agents to automate the entire software development process from requirements '
        'gathering to pull request creation. The framework consists of 8 specialized phases, each '
        'handled by a dedicated agent.'
    )

    add_heading(doc, '1.2 The 8 SDLC Phases', 2)
    phases = [
        ('Phase 1: Requirements', 'Extract functional and non-functional requirements from Jira tickets'),
        ('Phase 2: Architecture', 'Design system architecture with components and data flow'),
        ('Phase 3: Design Review', 'Critical review of architecture before implementation'),
        ('Phase 4: Implementation Plan', 'Create dependency-ordered task breakdown'),
        ('Phase 5: Implementation', 'Write production-ready Python code'),
        ('Phase 6: Review', 'Self-review for quality, security, and best practices'),
        ('Phase 7: Verification', 'Generate and execute Playwright tests'),
        ('Phase 8: Pull Request', 'Create GitHub PR with comprehensive documentation')
    ]
    for phase, description in phases:
        para = doc.add_paragraph()
        run = para.add_run(phase + ': ')
        run.bold = True
        para.add_run(description)

    doc.add_page_break()

    # 2. CONFIGURATION FILES
    add_heading(doc, '2. Configuration Files', 1)

    add_file_section(doc,
        'CLAUDE.md',
        'Primary workspace instructions for Claude Code',
        'Defines project-wide rules, constraints, and best practices that Claude must follow',
        [
            'Specifies hard constraints (code organization, phase rules)',
            'Documents all 8 SDLC phases with inputs/outputs',
            'Lists available MCP servers and environment variables',
            'Provides quick start commands and usage examples',
            'Defines security and safety rules'
        ]
    )

    add_file_section(doc,
        '.mcp.json',
        'Model Context Protocol (MCP) server configuration',
        'Configures external integrations for GitHub, Jira, and Confluence access',
        [
            'GitHub MCP: PR creation, issue management, code search',
            'EPAM Jira MCP: Ticket fetching, requirements extraction',
            'Playwright MCP: Browser automation for testing',
            'Stores authentication configuration (uses env vars)'
        ]
    )

    add_file_section(doc,
        '.claude/INDEX.md',
        'Navigation index for all Claude Code configuration',
        'Provides quick navigation to all agents, skills, rules, and commands',
        [
            'Links to all 10 agents',
            'Links to all 8 skills',
            'Links to 3 rule files',
            'Links to 6 command files',
            'Shows project structure at a glance'
        ]
    )

    add_file_section(doc,
        '.claude/settings.local.json',
        'Local Claude Code settings and permissions',
        'Stores user-specific settings and permission overrides',
        [
            'Tool execution permissions',
            'Allowed commands',
            'User preferences',
            'Not committed to git (local only)'
        ]
    )

    add_file_section(doc,
        '.claude/hooks/hooks.json',
        'Claude Code hook configuration',
        'Defines automated behaviors triggered by events',
        [
            'Pre-tool-use hooks',
            'Post-tool-use hooks',
            'Custom validations',
            'Automated checks'
        ]
    )

    doc.add_page_break()

    # 3. CLAUDE AGENTS
    add_heading(doc, '3. Claude Agents (10 Specialized Agents)', 1)
    doc.add_paragraph(
        'Agents are specialized AI assistants with specific roles, tool access, and expertise. '
        'Each agent is defined by a .agent.md file with frontmatter specifying capabilities.'
    )

    add_heading(doc, '3.1 Orchestrator Agent', 2)
    add_file_section(doc,
        '.claude/agents/sdlc.agent.md',
        'End-to-end SDLC orchestrator',
        'Runs all 8 phases sequentially by delegating to specialized step agents',
        [
            'Entry point for full pipeline execution',
            'Invoked as @sdlc or @sdlc from=<phase>',
            'Manages phase transitions and handoffs',
            'Validates phase completion before proceeding',
            'Tools: Read, Edit, Grep, Glob, Bash, Agent'
        ]
    )

    add_heading(doc, '3.2 Phase-Specific Agents', 2)

    add_file_section(doc,
        '.claude/agents/sdlc-step-01-requirements.agent.md',
        'Requirements extraction agent',
        'Derives functional and non-functional requirements from user stories and Jira tickets',
        [
            'Fetches Jira tickets via MCP',
            'Extracts FR (Functional Requirements)',
            'Extracts NFR (Non-Functional Requirements)',
            'Extracts AC (Acceptance Criteria)',
            'Uses "shall" language with P0/P1/P2 priorities',
            'Asks clarifying questions if ambiguous',
            'Output: requirements.md'
        ]
    )

    add_file_section(doc,
        '.claude/agents/sdlc-step-02-architecture.agent.md',
        'Architecture design agent',
        'Designs technical architecture from requirements',
        [
            'Defines component structure and boundaries',
            'Documents data flow and interfaces',
            'Creates API contracts',
            'Identifies risks with mitigations',
            'Records ADR-style decisions',
            'Output: architecture.md'
        ]
    )

    add_file_section(doc,
        '.claude/agents/sdlc-step-03-design-review.agent.md',
        'Design review agent',
        'Critically reviews architecture before implementation',
        [
            'Reviews architecture.md against requirements.md',
            'Produces verdict: approve/approve_with_concerns/reject',
            'Lists concerns with severity (Critical/Major/Minor)',
            'Read-only (never modifies source artifacts)',
            'Checks for scalability, security, maintainability',
            'Output: design-review.md'
        ]
    )

    add_file_section(doc,
        '.claude/agents/sdlc-step-04-impl-plan.agent.md',
        'Implementation planning agent',
        'Creates actionable implementation plan',
        [
            'Synthesizes requirements + architecture + design review',
            'Creates dependency-ordered task list',
            'Identifies files to create/modify',
            'Estimates complexity per task',
            'Ensures no orphaned tasks',
            'Output: impl-plan.md'
        ]
    )

    add_file_section(doc,
        '.claude/agents/sdlc-step-05-implementation.agent.md',
        'Implementation agent',
        'Writes production-ready Python code',
        [
            'Implements features following impl-plan.md',
            'Writes code ONLY under dev/ directory',
            'Uses type hints on all functions',
            'Validates inputs at system boundaries',
            'Error handling for external I/O',
            'No hardcoded secrets',
            'Output: Python code in dev/'
        ]
    )

    add_file_section(doc,
        '.claude/agents/sdlc-step-06-review.agent.md',
        'Code review agent',
        'Structured self-review before PR',
        [
            'Reviews implementation code',
            'Finds correctness, security, error handling issues',
            'Groups findings: Critical/Major/Minor',
            'Line-anchored findings with fix suggestions',
            'Checks for DRY violations',
            'Validates test coverage',
            'Output: Review findings report'
        ]
    )

    add_file_section(doc,
        '.claude/agents/sdlc-step-07-verify.agent.md',
        'Verification and testing agent',
        'Generates and executes Playwright tests',
        [
            'Generates TypeScript tests from acceptance criteria',
            'Writes tests ONLY under test-automation/ directory',
            'Runs Playwright tests and captures results',
            'Triages failures (test issue vs impl issue)',
            'Invokes self-healing agent for selector fixes',
            'Output: Playwright tests + verification report'
        ]
    )

    add_file_section(doc,
        '.claude/agents/sdlc-step-08-pr.agent.md',
        'Pull request creation agent',
        'Prepares and creates GitHub PR',
        [
            'Creates feature branch',
            'Generates PR description with sections:',
            '  - Summary',
            '  - Changes',
            '  - Test Evidence',
            '  - Limitations',
            '  - Reviewer Checklist',
            'Uses GitHub MCP to create PR',
            'Lists all changed files',
            'Requires user confirmation before push'
        ]
    )

    add_heading(doc, '3.3 Specialized Agents', 2)
    add_file_section(doc,
        '.claude/agents/sdlc-qa-self-healing.agent.md',
        'Self-healing test automation agent',
        'Automatically fixes failing Playwright test selectors',
        [
            'Detects "selector not found" failures',
            'Uses Playwright CLI to discover resilient locators',
            'Falls back to Playwright MCP if needed',
            'Patches Page Object Model (POM) classes',
            'Re-runs tests to verify fix',
            'Minimal blast radius changes'
        ]
    )

    doc.add_page_break()

    # 4. CLAUDE SKILLS
    add_heading(doc, '4. Claude Skills (8 Reusable Skills)', 1)
    doc.add_paragraph(
        'Skills are reusable task definitions invoked with /skill-name. Each skill has a SKILL.md '
        'file with instructions and may include reference documents.'
    )

    skills = [
        ('.claude/skills/sdlc-step-01-requirements/SKILL.md',
         'Requirements extraction skill',
         'Invoked with /sdlc-step-01-requirements to derive requirements from user stories'),

        ('.claude/skills/sdlc-step-02-architecture/SKILL.md',
         'Architecture design skill',
         'Invoked with /sdlc-step-02-architecture to create architecture.md'),

        ('.claude/skills/sdlc-step-03-design-review/SKILL.md',
         'Design review skill',
         'Invoked with /sdlc-step-03-design-review to review architecture'),

        ('.claude/skills/sdlc-step-04-impl-plan/SKILL.md',
         'Implementation planning skill',
         'Invoked with /sdlc-step-04-impl-plan to create task breakdown'),

        ('.claude/skills/sdlc-step-05-implementation/SKILL.md',
         'Implementation skill',
         'Invoked with /sdlc-step-05-implementation to write Python code'),

        ('.claude/skills/sdlc-step-06-review/SKILL.md',
         'Code review skill',
         'Invoked with /sdlc-step-06-review to perform self-review'),

        ('.claude/skills/sdlc-step-07-verify/SKILL.md',
         'Verification skill',
         'Invoked with /sdlc-step-07-verify to generate and run tests'),

        ('.claude/skills/sdlc-step-08-pr/SKILL.md',
         'Pull request skill',
         'Invoked with /sdlc-step-08-pr to create GitHub PR')
    ]

    for skill_path, name, purpose in skills:
        para = doc.add_paragraph()
        run = para.add_run(f"📄 {skill_path}")
        run.bold = True
        run.font.size = Pt(11)
        para = doc.add_paragraph(f"Purpose: {purpose}")
        doc.add_paragraph()

    add_heading(doc, '4.1 Skill Reference Documents', 2)
    doc.add_paragraph(
        'The verify skill includes specialized reference documents:'
    )

    references = [
        'qa-generate-patterns.md: Test generation patterns',
        'qa-self-heal-selectors.md: Selector healing strategies',
        'qa-verify-triage.md: Failure triage procedures',
        'report-template.md: Verification report template'
    ]
    for ref in references:
        doc.add_paragraph(ref, style='List Bullet')

    doc.add_page_break()

    # 5. CLAUDE RULES
    add_heading(doc, '5. Claude Rules (3 Enforcement Rules)', 1)
    doc.add_paragraph(
        'Rules define constraints and best practices that Claude must follow. '
        'Located in .claude/rules/'
    )

    add_file_section(doc,
        '.claude/rules/claude-code-best-practices.md',
        'Core Claude Code usage patterns',
        'Enforces proper tool selection and agent usage',
        [
            'Tool Selection: Use Read instead of cat, Grep instead of grep',
            'Bash Safety: Never skip hooks, never force push without approval',
            'File Operations: Always use absolute paths',
            'Agent Usage: Use specialized agents, spawn in parallel when independent',
            'Context Management: Keep responses ≤100 words',
            'Memory: Save cross-session knowledge properly',
            'Security: Never output secrets, validate inputs',
            'Code Quality: No premature abstractions, minimal comments'
        ]
    )

    add_file_section(doc,
        '.claude/rules/sdlc-workflow.md',
        'SDLC phase sequencing and constraints',
        'Enforces strict phase ordering and quality gates',
        [
            'Phase Sequence: Must execute 1→2→3→4→5→6→7→8',
            'File Locations: Python in dev/, TypeScript in test-automation/',
            'Documentation Consistency: Keep all docs aligned',
            'Phase Transitions: Never skip, never implement before planning',
            'Quality Gates: Exit criteria for each phase',
            'Git Workflow: Commit format, scope per phase',
            'Forbidden Actions: No secrets, no auto-merge, no skip verification'
        ]
    )

    add_file_section(doc,
        '.claude/rules/mcp-integration.md',
        'MCP server usage guidelines',
        'Defines how to interact with GitHub, Jira, and Confluence via MCP',
        [
            'Available Servers: github, epam-jira, epam-confluence',
            'Authentication: Use environment variables only',
            'Tool Priority: MCP → CLI → REST API → Manual',
            'GitHub Usage: Prefer MCP for all GitHub operations',
            'Jira Usage: Fetch tickets, extract requirements',
            'Confluence Usage: Fetch context documentation',
            'Error Handling: Fallback strategies when MCP unavailable'
        ]
    )

    add_file_section(doc,
        '.claude/rules/python-rules.md',
        'Python code standards',
        'Enforces Python best practices for dev/ directory',
        [
            'Type hints required on all functions',
            'Input validation at system boundaries',
            'Error handling for external I/O',
            'No hardcoded secrets',
            'PEP 8 compliance',
            'Docstrings for public APIs'
        ]
    )

    add_file_section(doc,
        '.claude/rules/typescript-playwright-rules.md',
        'TypeScript and Playwright test standards',
        'Enforces test automation best practices for test-automation/ directory',
        [
            'Page Object Model (POM) pattern required',
            'Resilient selectors (data-testid preferred)',
            'Proper async/await usage',
            'Test independence',
            'Clear test descriptions',
            'Fixture management'
        ]
    )

    doc.add_page_break()

    # 6. CLAUDE COMMANDS
    add_heading(doc, '6. Claude Commands (6 Usage Guides)', 1)
    doc.add_paragraph(
        'Commands provide user-facing documentation for common tasks. '
        'Located in .claude/commands/'
    )

    commands = [
        ('run-full-pipeline.md', 'Execute complete 8-phase SDLC', 'Usage: /sdlc'),
        ('resume-from-phase.md', 'Resume from specific phase', 'Usage: /sdlc from=<phase>'),
        ('check-status.md', 'Check SDLC progress', 'Usage: "What\'s the status?"'),
        ('run-tests.md', 'Run verification tests', 'Usage: /sdlc-step-07-verify'),
        ('fetch-jira-ticket.md', 'Fetch Jira ticket via MCP', 'Usage: "Fetch PROJ-1234"'),
        ('create-pr.md', 'Create GitHub PR', 'Usage: /sdlc-step-08-pr')
    ]

    for cmd_file, description, usage in commands:
        para = doc.add_paragraph()
        run = para.add_run(f"📄 .claude/commands/{cmd_file}")
        run.bold = True
        run.font.size = Pt(11)
        doc.add_paragraph(f"Description: {description}")
        doc.add_paragraph(f"Usage: {usage}")
        doc.add_paragraph()

    doc.add_page_break()

    # 7. PYTHON IMPLEMENTATION
    add_heading(doc, '7. Python Implementation (dev/ Directory)', 1)
    doc.add_paragraph(
        'The dev/ directory contains all Python implementation code. '
        'This is the ONLY location for production Python code.'
    )

    add_file_section(doc,
        'dev/app.py',
        'Main Flask application',
        'Provides HTTP API for PDF upload functionality',
        [
            'Flask web server with CORS support',
            'POST /upload endpoint for file uploads',
            'File validation using validators.py',
            'File storage using storage.py',
            'Returns JSON responses with status and metadata',
            'Error handling for validation failures'
        ]
    )

    add_file_section(doc,
        'dev/validators.py',
        'File validation module',
        'Validates uploaded files against business rules',
        [
            'validate_file_type(): Checks PDF extension and MIME type',
            'validate_file_size(): Enforces 50 MB size limit',
            'validate_file_name(): Checks for path traversal attacks',
            'Uses magic bytes for MIME type verification',
            'Returns ValidationResult with success/error details'
        ]
    )

    add_file_section(doc,
        'dev/storage.py',
        'File storage module',
        'Handles secure file storage operations',
        [
            'store_file(): Saves uploaded files to upload/ directory',
            'get_upload_metadata(): Returns file metadata',
            'Prevents directory traversal',
            'Generates unique filenames if needed',
            'Creates upload directory if missing',
            'Returns storage location and timestamp'
        ]
    )

    add_file_section(doc,
        'dev/config.py',
        'Configuration management',
        'Centralized configuration for the application',
        [
            'MAX_FILE_SIZE: 50 MB limit',
            'ALLOWED_EXTENSIONS: PDF only',
            'UPLOAD_FOLDER: upload/ directory',
            'Environment-based configuration',
            'Type-safe configuration class'
        ]
    )

    add_file_section(doc,
        'dev/test_validators.py',
        'Unit tests for validators',
        'Pytest-based unit tests for validation logic',
        [
            'Tests valid PDF uploads',
            'Tests file type validation',
            'Tests file size validation (50 MB limit)',
            'Tests filename validation',
            'Tests malicious filename detection',
            'Uses pytest fixtures for test files'
        ]
    )

    add_file_section(doc,
        'dev/test_storage.py',
        'Unit tests for storage',
        'Pytest-based unit tests for storage logic',
        [
            'Tests successful file storage',
            'Tests metadata retrieval',
            'Tests directory creation',
            'Tests path traversal prevention',
            'Cleans up test files after execution'
        ]
    )

    add_file_section(doc,
        'dev/static/index.html',
        'Web UI for file upload',
        'User interface for PDF upload functionality',
        [
            'File selection interface',
            'Drag-and-drop support',
            'Upload progress indicator',
            'Success/error messaging',
            'Displays upload timestamp in IST',
            'Responsive design'
        ]
    )

    add_file_section(doc,
        'dev/static/upload.js',
        'Frontend JavaScript',
        'Client-side logic for file upload',
        [
            'Handles file selection and drag-drop',
            'Client-side validation (PDF, 50 MB)',
            'AJAX upload to /upload endpoint',
            'Progress tracking',
            'Error handling and user feedback',
            'Timestamp display in IST'
        ]
    )

    add_file_section(doc,
        'dev/static/styles.css',
        'UI styling',
        'CSS styles for the upload interface',
        [
            'Modern, clean design',
            'Responsive layout',
            'Upload button styling',
            'Success/error message styling',
            'Progress bar styling'
        ]
    )

    add_file_section(doc,
        'dev/requirements.txt',
        'Python dependencies',
        'Lists all Python packages required for the application',
        [
            'Flask: Web framework',
            'python-magic: MIME type detection',
            'pytest: Testing framework',
            'flask-cors: CORS support',
            'Other dependencies with versions'
        ]
    )

    add_file_section(doc,
        'dev/README.md',
        'Development documentation',
        'Setup and usage guide for developers',
        [
            'Installation instructions',
            'Running the application',
            'API documentation',
            'Testing instructions',
            'Development workflow'
        ]
    )

    add_file_section(doc,
        'dev/RUN_NOTES.md',
        'Operational notes',
        'Runtime information and known issues',
        [
            'How to start the server',
            'Port configuration',
            'Environment variables needed',
            'Common troubleshooting',
            'Production deployment notes'
        ]
    )

    add_file_section(doc,
        'dev/TESTING.md',
        'Testing documentation',
        'Guide for running and writing tests',
        [
            'Unit test execution',
            'Integration test setup',
            'Test coverage requirements',
            'Mocking strategies',
            'CI/CD integration'
        ]
    )

    doc.add_page_break()

    # 8. TEST AUTOMATION
    add_heading(doc, '8. Test Automation (test-automation/ Directory)', 1)
    doc.add_paragraph(
        'The test-automation/ directory contains all Playwright TypeScript tests. '
        'This is the ONLY location for test automation code.'
    )

    add_file_section(doc,
        'test-automation/playwright.config.ts',
        'Playwright configuration',
        'Configures test execution settings',
        [
            'Browser configuration (Chromium, Firefox, WebKit)',
            'Base URL for tests',
            'Timeout settings',
            'Reporter configuration',
            'Screenshot/video settings',
            'Parallel execution settings'
        ]
    )

    add_file_section(doc,
        'test-automation/src/pages/UploadPage.ts',
        'Page Object Model for upload page',
        'Encapsulates upload page interactions',
        [
            'Locator definitions with data-testid',
            'selectFile(): File selection method',
            'clickUpload(): Upload button click',
            'getSuccessMessage(): Success message retrieval',
            'getErrorMessage(): Error message retrieval',
            'Resilient selectors for self-healing'
        ]
    )

    add_file_section(doc,
        'test-automation/src/config/test.config.ts',
        'Test configuration',
        'Centralized test configuration values',
        [
            'Base URL configuration',
            'File size limits',
            'Timeout values',
            'Fixture paths',
            'Environment-specific settings'
        ]
    )

    add_file_section(doc,
        'test-automation/src/models/types.ts',
        'TypeScript type definitions',
        'Shared types and interfaces',
        [
            'UploadResult interface',
            'ValidationError interface',
            'TestFixture types',
            'API response types',
            'Type safety for tests'
        ]
    )

    add_file_section(doc,
        'test-automation/src/utils/file-fixtures.ts',
        'Test file fixture utilities',
        'Helper functions for test file management',
        [
            'createTestPDF(): Generates test PDF files',
            'getFixturePath(): Returns fixture file paths',
            'generateLargeFile(): Creates large test files',
            'cleanupFixtures(): Cleans up test files'
        ]
    )

    add_file_section(doc,
        'test-automation/src/utils/storage-helper.ts',
        'Storage verification utilities',
        'Helpers for verifying file storage',
        [
            'verifyFileStored(): Checks file exists in storage',
            'getStoredFileMetadata(): Retrieves file metadata',
            'cleanupStoredFiles(): Cleans up test files',
            'File system interaction for verification'
        ]
    )

    add_file_section(doc,
        'test-automation/src/utils/accessibility-helper.ts',
        'Accessibility testing utilities',
        'Helpers for a11y testing',
        [
            'checkA11y(): Runs accessibility checks',
            'getAriaLabels(): Retrieves ARIA labels',
            'verifyKeyboardNav(): Tests keyboard navigation',
            'WCAG 2.1 compliance checks'
        ]
    )

    add_heading(doc, '8.1 Test Specification Files', 2)

    test_specs = [
        ('file-selection.spec.ts', 'Tests file selection UI', 'AC-001: File selection interface'),
        ('file-validation.spec.ts', 'Tests file validation logic', 'AC-002: PDF validation, AC-003: Size validation'),
        ('upload-transmission.spec.ts', 'Tests upload transmission', 'AC-004: Successful upload, AC-005: Upload timestamp'),
        ('upload-progress.spec.ts', 'Tests progress indication', 'AC-006: Progress feedback'),
        ('success-error-handling.spec.ts', 'Tests success/error messages', 'AC-007: Success message, AC-008: Error messages'),
        ('backend-api.spec.ts', 'Tests backend API', 'API endpoint validation'),
        ('nfr-accessibility.spec.ts', 'Tests accessibility', 'NFR-001: WCAG 2.1 AA compliance'),
        ('nfr-security.spec.ts', 'Tests security controls', 'NFR-002: Path traversal prevention')
    ]

    for spec_file, description, coverage in test_specs:
        para = doc.add_paragraph()
        run = para.add_run(f"📄 test-automation/tests/{spec_file}")
        run.bold = True
        run.font.size = Pt(10)
        doc.add_paragraph(f"Purpose: {description}")
        doc.add_paragraph(f"Coverage: {coverage}")
        doc.add_paragraph()

    add_file_section(doc,
        'test-automation/VERIFICATION_REPORT.md',
        'Verification test results',
        'Comprehensive report of all test executions',
        [
            'Test execution summary (pass/fail counts)',
            'Per-test results with screenshots',
            'Failure analysis and triage',
            'Coverage mapping to acceptance criteria',
            'Self-healing actions taken',
            'Overall verification verdict'
        ]
    )

    doc.add_page_break()

    # 9. SDLC DOCUMENTATION FILES
    add_heading(doc, '9. SDLC Documentation Files (Root Directory)', 1)
    doc.add_paragraph(
        'These are the artifacts produced by each SDLC phase. '
        'They form a dependency chain and must remain consistent.'
    )

    add_file_section(doc,
        'user-story.md',
        'Input: Feature requirements',
        'The immutable source of truth for the feature being built',
        [
            'Written by product owner or fetched from Jira',
            'Contains user story, acceptance criteria, context',
            'Never modified by SDLC pipeline',
            'Input to Phase 1 (Requirements)'
        ]
    )

    add_file_section(doc,
        'requirements.md',
        'Phase 1 Output: Testable requirements',
        'Formal requirements derived from user-story.md',
        [
            'FR (Functional Requirements) with IDs',
            'NFR (Non-Functional Requirements)',
            'AC (Acceptance Criteria) mapped to FR',
            'Uses "shall" language',
            'Priorities: P0 (critical), P1 (important), P2 (nice-to-have)',
            'Input to Phase 2 (Architecture)'
        ]
    )

    add_file_section(doc,
        'architecture.md',
        'Phase 2 Output: System architecture',
        'Technical design of the system',
        [
            'Component definitions and boundaries',
            'Data flow diagrams (text or ASCII)',
            'Interface contracts and APIs',
            'Technology choices with rationale',
            'Risks and mitigations',
            'ADR-style decisions',
            'Input to Phase 3 (Design Review) and Phase 4 (Impl Plan)'
        ]
    )

    add_file_section(doc,
        'design-review.md',
        'Phase 3 Output: Architecture review',
        'Critical review of architecture.md',
        [
            'Verdict: approve / approve_with_concerns / reject',
            'List of concerns with severity (Critical/Major/Minor)',
            'Risk assessment',
            'Scalability analysis',
            'Security considerations',
            'Recommendation with rationale',
            'Input to Phase 4 (Impl Plan)'
        ]
    )

    add_file_section(doc,
        'impl-plan.md',
        'Phase 4 Output: Implementation plan',
        'Actionable task breakdown for implementation',
        [
            'Dependency-ordered task list',
            'File paths to create/modify',
            'Module breakdown',
            'Complexity estimates',
            'No orphaned tasks',
            'Self-contained, actionable items',
            'Input to Phase 5 (Implementation)'
        ]
    )

    add_file_section(doc,
        'review-report.md',
        'Phase 6 Output: Code review findings',
        'Self-review results before PR',
        [
            'Findings grouped: Critical/Major/Minor',
            'Line-anchored findings with file:line references',
            'Fix suggestions for each finding',
            'Security issues flagged',
            'DRY violations identified',
            'Test coverage gaps',
            'Overall code quality assessment'
        ]
    )

    add_file_section(doc,
        'verification-report.md',
        'Phase 7 Output: Test results',
        'Comprehensive verification results',
        [
            'Test execution summary',
            'Pass/fail counts',
            'Per-test results with evidence',
            'Failure triage (test issue vs impl issue)',
            'Self-healing actions taken',
            'Coverage mapping to acceptance criteria',
            'Overall verification verdict',
            'Input to Phase 8 (PR)'
        ]
    )

    add_file_section(doc,
        'pr-package.md',
        'Phase 8 Output: PR preparation',
        'Comprehensive PR documentation',
        [
            'PR title and description',
            'Summary of changes',
            'Test evidence (links to reports)',
            'Known limitations',
            'Reviewer checklist',
            'Changed files list',
            'Used to create GitHub PR'
        ]
    )

    doc.add_page_break()

    # 10. MCP INTEGRATION
    add_heading(doc, '10. MCP Integration', 1)

    add_heading(doc, '10.1 What is MCP?', 2)
    doc.add_paragraph(
        'Model Context Protocol (MCP) is a standard for connecting AI models to external tools '
        'and data sources. This framework uses MCP to integrate with GitHub, Jira, and Confluence.'
    )

    add_heading(doc, '10.2 Configured MCP Servers', 2)

    mcp_servers = [
        ('GitHub MCP', [
            'Create and manage pull requests',
            'Create and update issues',
            'Search code repositories',
            'List commits and files',
            'Get PR status and reviews',
            'Merge pull requests'
        ]),
        ('EPAM Jira MCP', [
            'Fetch Jira tickets by ID',
            'Extract requirements from tickets',
            'Get project issues',
            'Search for tickets',
            'Get issue watchers and transitions',
            'Add comments to tickets'
        ]),
        ('Playwright MCP', [
            'Browser automation',
            'Element discovery and inspection',
            'Selector generation',
            'Screenshot capture',
            'Network monitoring',
            'Console message capture'
        ])
    ]

    for server_name, capabilities in mcp_servers:
        para = doc.add_paragraph()
        run = para.add_run(server_name)
        run.bold = True
        run.font.size = Pt(12)
        for capability in capabilities:
            doc.add_paragraph(capability, style='List Bullet')
        doc.add_paragraph()

    add_heading(doc, '10.3 Environment Variables Required', 2)
    doc.add_paragraph(
        'The following environment variables must be set for MCP servers:'
    )
    env_vars = [
        'GITHUB_PERSONAL_ACCESS_TOKEN: GitHub API access',
        'EPAM_JIRA_API_TOKEN: Jira API access',
        'JIRA_URL: https://jiraeu.epam.com',
        'JIRA_USERNAME: Your EPAM email'
    ]
    for var in env_vars:
        doc.add_paragraph(var, style='List Bullet')

    doc.add_page_break()

    # 11. WORKFLOW SUMMARY
    add_heading(doc, '11. Complete Workflow Summary', 1)

    add_heading(doc, '11.1 Typical Workflow', 2)
    doc.add_paragraph(
        '1. User invokes: /sdlc or "Run full SDLC pipeline"'
    )
    doc.add_paragraph(
        '2. sdlc.agent.md orchestrator starts'
    )
    doc.add_paragraph(
        '3. Phase 1: sdlc-step-01-requirements.agent.md reads user-story.md, produces requirements.md'
    )
    doc.add_paragraph(
        '4. Phase 2: sdlc-step-02-architecture.agent.md reads requirements.md, produces architecture.md'
    )
    doc.add_paragraph(
        '5. Phase 3: sdlc-step-03-design-review.agent.md reviews architecture.md, produces design-review.md'
    )
    doc.add_paragraph(
        '6. Phase 4: sdlc-step-04-impl-plan.agent.md synthesizes all docs, produces impl-plan.md'
    )
    doc.add_paragraph(
        '7. Phase 5: sdlc-step-05-implementation.agent.md follows impl-plan.md, writes code in dev/'
    )
    doc.add_paragraph(
        '8. Phase 6: sdlc-step-06-review.agent.md reviews dev/ code, produces review-report.md'
    )
    doc.add_paragraph(
        '9. Phase 7: sdlc-step-07-verify.agent.md generates tests in test-automation/, runs them, produces verification-report.md'
    )
    doc.add_paragraph(
        '10. Phase 8: sdlc-step-08-pr.agent.md creates feature branch, opens GitHub PR via MCP'
    )

    add_heading(doc, '11.2 File Flow Diagram (Text)', 2)
    flow_lines = [
        'user-story.md (input)',
        '    ↓',
        'requirements.md (Phase 1)',
        '    ↓',
        'architecture.md (Phase 2)',
        '    ↓',
        'design-review.md (Phase 3)',
        '    ↓',
        'impl-plan.md (Phase 4)',
        '    ↓',
        'dev/**/*.py (Phase 5)',
        '    ↓',
        'review-report.md (Phase 6)',
        '    ↓',
        'test-automation/**/*.spec.ts + verification-report.md (Phase 7)',
        '    ↓',
        'GitHub PR (Phase 8)'
    ]
    for line in flow_lines:
        doc.add_paragraph(line)

    add_heading(doc, '11.3 Key Benefits', 2)
    benefits = [
        'Automated requirements extraction from Jira',
        'Consistent documentation across all phases',
        'Production-ready code with type safety',
        'Automated test generation and execution',
        'Self-healing test selectors',
        'Quality gates prevent bad code from advancing',
        'Complete traceability from requirement to test',
        'Saves 70-80% of manual SDLC effort'
    ]
    for benefit in benefits:
        doc.add_paragraph(benefit, style='List Bullet')

    add_heading(doc, '11.4 Directory Structure Quick Reference', 2)
    structure = [
        '.claude/ - All Claude Code configuration',
        '├── agents/ - 10 specialized agents',
        '├── skills/ - 8 reusable skills',
        '├── rules/ - 3 enforcement rules',
        '├── commands/ - 6 usage guides',
        '└── hooks/ - Event hooks',
        '',
        'dev/ - Python implementation code',
        '├── app.py - Flask application',
        '├── validators.py - Validation logic',
        '├── storage.py - Storage logic',
        '└── static/ - Web UI',
        '',
        'test-automation/ - Playwright tests',
        '├── src/pages/ - Page Object Models',
        '├── src/utils/ - Test utilities',
        '└── tests/ - Test specifications',
        '',
        'Root Documentation:',
        '├── user-story.md - Input',
        '├── requirements.md - Phase 1 output',
        '├── architecture.md - Phase 2 output',
        '├── design-review.md - Phase 3 output',
        '├── impl-plan.md - Phase 4 output',
        '├── review-report.md - Phase 6 output',
        '└── verification-report.md - Phase 7 output'
    ]
    for line in structure:
        if line == '':
            doc.add_paragraph()
        else:
            para = doc.add_paragraph(line)
            para.style.font.name = 'Courier New'
            para.style.font.size = Pt(10)

    doc.add_page_break()

    # Conclusion
    add_heading(doc, '12. Conclusion', 1)
    doc.add_paragraph(
        'This AI-powered SDLC framework demonstrates a production-ready approach to automating '
        'software development using Claude Code agents, MCP integrations, and specialized skills. '
        'By enforcing strict phase sequencing, quality gates, and clear separation of concerns, '
        'the framework ensures consistent, high-quality output from requirements to pull request.'
    )

    doc.add_paragraph(
        'Each file in the framework serves a specific purpose and works together to create a '
        'complete, automated development pipeline that significantly reduces manual effort while '
        'maintaining code quality and security standards.'
    )

    # Footer
    doc.add_paragraph()
    doc.add_paragraph()
    footer = doc.add_paragraph('---')
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer = doc.add_paragraph('Generated by EPAM Capstone Project')
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer = doc.add_paragraph('AI-Powered SDLC Framework')
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Save document
    output_path = 'SDLC_Framework_Complete_Documentation.docx'
    doc.save(output_path)
    print(f"✅ Documentation generated successfully: {output_path}")
    print(f"📄 Document contains comprehensive explanation of all framework files")
    return output_path

if __name__ == '__main__':
    output_file = main()
    print(f"\n✅ Success! Open '{output_file}' to view the complete framework documentation.")
