---
name: Reverse String Skill
description: Reverse a string input and return the reversed string as output.
---

# Reverse String Skill

## Purpose
This skill accepts a single text string as input and returns the same string with characters in reverse order.

## Input
A plain string value such as:

```text
"hello world"
```

## Output
The reversed string such as:

```text
"dlrow olleh"
```

## Behavior
Given an input string, the skill must:

1. Read the input string.
2. Reverse the character order.
3. Return the reversed string.

## Example

```text
Input:  "Playwright"
Output: "thwriyalP"
```

## Implementation Guidance
Use a language-native reversal operation, or an algorithm such as:

```text
for each character in the input string from end to start:
    append to output
return output
```

## Validation
Ensure that:
- Empty strings remain empty.
- Strings with spaces preserve spacing in reversed order.
- The output is exactly the reversed input string.
