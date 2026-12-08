---
description: Python project engineering standards and coding rules
paths:
  - "**/*.py"
alwaysApply: true
---

# Python Coding Standards

## General Principles

- Write clean, production-grade Python code.
- Prioritize readability over cleverness.
- Follow SOLID, DRY, and KISS principles.
- Prefer explicit code over implicit behavior.
- Avoid unnecessary abstractions.
- Keep functions small and focused.

---

# Python Version

- Use Python 3.11+ features when appropriate.
- Use type hints everywhere.
- Prefer modern typing syntax:
  - `list[str]` instead of `List[str]`
  - `dict[str, Any]` instead of `Dict[str, Any]`

---

# Imports

## Rules

- Use absolute imports.
- Group imports in this order:
  1. Standard library
  2. Third-party libraries
  3. Local project imports

## Example

```python
import json
from pathlib import Path

import requests
from pydantic import BaseModel

from src.clients.api_client import APIClient