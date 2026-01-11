# Test JSON Import Format

This document explains how to structure a JSON file for importing tests (mock sets) into the quiz platform.

## Overview

You can create a complete test with sections and questions by uploading a single JSON file. The system will create the mock set, all sections, and all questions automatically.

## JSON Structure

```json
{
  "title": "Test Title",
  "description": "Description of the test",
  "price": 0,
  "durationMinutes": 60,
  "sections": [
    {
      "name": "Section Name",
      "type": "aptitude",
      "order": 1,
      "questions": [
        {
          "type": "MCQ",
          "questionText": "What is 2 + 2?",
          "options": ["2", "3", "4", "5"],
          "correctAnswer": "4",
          "marks": 1
        }
      ]
    }
  ]
}
```

## Field Reference

### Mock Set (Root Level)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | Yes | Name of the test |
| `description` | string | No | Description shown to users |
| `price` | number | No | Price in INR (0 for free, default: 0) |
| `durationMinutes` | number | No | Test duration in minutes (default: 60) |
| `sections` | array | Yes | Array of section objects |

### Section

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Section name (e.g., "Aptitude", "Reasoning") |
| `type` | string | Yes | Section type: `aptitude`, `reasoning`, or `coding` |
| `order` | number | No | Display order (default: array index) |
| `questions` | array | Yes | Array of question objects |

### Question Types

#### MCQ (Multiple Choice Question)

```json
{
  "type": "MCQ",
  "questionText": "Which planet is closest to the Sun?",
  "options": ["Venus", "Mercury", "Mars", "Earth"],
  "correctAnswer": "Mercury",
  "marks": 1,
  "negativeMarks": 0.25
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | Yes | Must be `MCQ` |
| `questionText` | string | Yes | The question text |
| `options` | array | Yes | Array of answer choices (2-6 options) |
| `correctAnswer` | string | Yes | Must match one of the options exactly |
| `marks` | number | No | Points for correct answer (default: 1) |
| `negativeMarks` | number | No | Points deducted for wrong answer (default: 0) |

#### NAT (Numerical Answer Type)

```json
{
  "type": "NAT",
  "questionText": "Calculate: 15 x 8 = ?",
  "correctAnswer": "120",
  "marks": 2,
  "negativeMarks": 0
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | Yes | Must be `NAT` |
| `questionText` | string | Yes | The question text |
| `correctAnswer` | string | Yes | The correct numerical answer as string |
| `marks` | number | No | Points for correct answer (default: 1) |
| `negativeMarks` | number | No | Points deducted for wrong answer (default: 0) |

#### CODING

```json
{
  "type": "CODING",
  "questionText": "Write a function that returns the sum of two numbers.",
  "correctAnswer": "function add(a, b) { return a + b; }",
  "marks": 5,
  "allowedLanguages": ["python", "java", "javascript"],
  "codeTemplate": {
    "python": "def add(a, b):\n    # Write your code here\n    pass",
    "java": "public static int add(int a, int b) {\n    // Write your code here\n    return 0;\n}",
    "javascript": "function add(a, b) {\n    // Write your code here\n}"
  },
  "testCases": [
    { "input": "2, 3", "expectedOutput": "5" },
    { "input": "0, 0", "expectedOutput": "0" },
    { "input": "-1, 1", "expectedOutput": "0" }
  ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | string | Yes | Must be `CODING` |
| `questionText` | string | Yes | Problem description |
| `correctAnswer` | string | Yes | Reference solution (for grading) |
| `marks` | number | No | Points for correct answer (default: 1) |
| `negativeMarks` | number | No | Points deducted for wrong answer (default: 0) |
| `allowedLanguages` | array | No | Languages allowed: `python`, `java`, `c`, `cpp`, `javascript` |
| `codeTemplate` | object | No | Starter code per language |
| `testCases` | array | No | Test cases with input/expected output |

## Complete Example

```json
{
  "title": "Basic Aptitude Test",
  "description": "Test your logical and numerical reasoning skills",
  "price": 99,
  "durationMinutes": 45,
  "sections": [
    {
      "name": "Numerical Ability",
      "type": "aptitude",
      "order": 1,
      "questions": [
        {
          "type": "MCQ",
          "questionText": "What is 25% of 200?",
          "options": ["25", "50", "75", "100"],
          "correctAnswer": "50",
          "marks": 1,
          "negativeMarks": 0.25
        },
        {
          "type": "NAT",
          "questionText": "If a train travels 120 km in 2 hours, what is its speed in km/h?",
          "correctAnswer": "60",
          "marks": 2,
          "negativeMarks": 0.5
        }
      ]
    },
    {
      "name": "Logical Reasoning",
      "type": "reasoning",
      "order": 2,
      "questions": [
        {
          "type": "MCQ",
          "questionText": "Complete the series: 2, 4, 8, 16, ?",
          "options": ["24", "32", "28", "30"],
          "correctAnswer": "32",
          "marks": 1,
          "negativeMarks": 0.33
        }
      ]
    },
    {
      "name": "Programming",
      "type": "coding",
      "order": 3,
      "questions": [
        {
          "type": "CODING",
          "questionText": "Write a function to check if a number is even.",
          "correctAnswer": "def is_even(n): return n % 2 == 0",
          "marks": 5,
          "allowedLanguages": ["python", "javascript"],
          "codeTemplate": {
            "python": "def is_even(n):\n    # Return True if n is even, False otherwise\n    pass",
            "javascript": "function isEven(n) {\n    // Return true if n is even, false otherwise\n}"
          },
          "testCases": [
            { "input": "2", "expectedOutput": "True" },
            { "input": "3", "expectedOutput": "False" },
            { "input": "0", "expectedOutput": "True" }
          ]
        }
      ]
    }
  ]
}
```

## Section Types

| Type | Description |
|------|-------------|
| `aptitude` | Numerical ability, quantitative aptitude |
| `reasoning` | Logical reasoning, verbal reasoning |
| `coding` | Programming and coding questions |

## Allowed Programming Languages

For CODING questions, you can specify which languages are allowed:

| Language | Value |
|----------|-------|
| Python | `python` |
| Java | `java` |
| C | `c` |
| C++ | `cpp` |
| JavaScript | `javascript` |

If `allowedLanguages` is not specified, all languages are allowed by default.

## Tips

1. **Validate JSON**: Use a JSON validator before uploading to catch syntax errors
2. **Match answers exactly**: For MCQ, `correctAnswer` must exactly match one of the `options`
3. **Use string for NAT answers**: Even numeric answers should be in quotes: `"correctAnswer": "42"`
4. **Order sections**: Use the `order` field to control section display order
5. **Code templates**: Provide starter code to guide students on function signatures
6. **Test cases**: Include diverse test cases including edge cases

## Validation

The system validates:
- Required fields are present
- Section type is valid (`aptitude`, `reasoning`, `coding`)
- Question type is valid (`MCQ`, `NAT`, `CODING`)
- MCQ questions have options array
- MCQ correctAnswer matches one of the options
- At least one section with at least one question
