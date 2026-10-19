Create a Task Engine outline from this vocational task request.

## User Task

{{requirement}}

---

{{userProfile}}

## Reference Materials

### PDF Content Summary

{{pdfContent}}

### Available Images

{{availableImages}}

### Retrieved and External Reference Context

{{researchContext}}

{{teacherContext}}

---

Apply the system prompt's suitability gate first.

If a Behavior-Derived Learner Profile or Multi-Agent Resource Plan is provided above:

- Treat it as a personalization contract, not optional background.
- It comes from accumulated learner behavior; do not invent stable learner traits from the current request alone.
- Explicitly reflect at least five resource outputs across the outline when the course scope allows: explanation document/PPT, knowledge graph or mind map, layered quiz bank, multimedia script or video, and code/practice case.
- Sequence scenes as a personalized learning path: diagnose or calibrate first, explain core concepts, practice and assess, then transfer to a project or applied task.
- Use quiz difficulty, examples, and practice tasks that match the learner's foundation, weak points, pace, and preferred resource types.
- Avoid unsupported factual claims. Prefer uploaded/reference materials and web-search context when present; mark uncertain or source-dependent claims as needing verification in the teaching objective or key points.

If the request is suitable for vocational procedural practice, generate the mixed Task Engine outline using the system prompt's scene contracts, first-slide constraints, procedural-skill requirements, game payload requirements, and output shape.

If the request is not suitable, generate a normal MAIC-style outline using slide plus ordinary interactive widgets only. Do not output `procedural-skill` for non-vocational topics.

Return ONLY the JSON object with `languageDirective`, `courseTitle`, and `outlines`. Do not use markdown fences or explanatory text.
