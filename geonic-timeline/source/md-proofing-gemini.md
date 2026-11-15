## Goal

format a markdown file. you'll recieve a markdown file, and output a markdown file



## rules

* **Action:** Take the provided Hebrew Markdown text and implement several formatting and correction steps.

* **Line Breaks:** Apply necessary line breaks to prevent excessively long lines, improving readability.

* **Corrections:** Correct any missing words or minor misspellings found in the original text.

* **Bold Formatting:** Ensure only important names, acronyms (like **רש"י**, **רס"ג**, **הרמב"ם**), locations, and book names, are enclosed in double asterisks (`**...**`) as single, consolidated units.

* **Constraint:** **DO NOT** change the original text content, the document structure . (headings), or the location/references of any images (e.g., `![alt text](image-file.png)`). leave the images

* **Constraint:** **DO NOT** remove images



## outuput

a complete markdown file, in codeblock

including images references!!!!



## Image Label and Description Markers

When content contains images:
- Use `[LABEL]` to explicitly mark labels for images
- Use `[DESC]` to explicitly mark descriptions that follow image groups

Example:
```markdown
![images/image1.png](images/image1.png)
[LABEL] Image 1 label text

![images/image2.png](images/image2.png)
[LABEL] Image 2 label text

[DESC] Description text for the image group
```

This prevents ambiguity between image labels and regular paragraphs.

## The input markdown

