"""Rebuild public attributions without copying question data into public assets."""
from pathlib import Path
from zipfile import ZipFile

root = Path(".cache/p103")
notices = ["""QuizTantra educational extracts, edition 4

CodePrep · https://codeprep.dev
https://github.com/codeprepdev/codeprep-questions
Creative Commons Attribution 4.0 International
https://creativecommons.org/licenses/by/4.0/
Selected interview questions adapted for QuizTantra. Formatting, order,
tags, grading and difficulty may differ. No endorsement is implied.

MIT material below has been selected and adapted for study. Changes include
formatting, excerpting, new prompts, worked examples and answer options."""]
for name, repo in [
    ("math", "openai/grade-school-math"),
    ("humaneval", "openai/human-eval"),
    ("js", "lydiahallie/javascript-questions"),
]:
    notices.append("https://github.com/" + repo + "\n" +
                   (root / (name + ".license")).read_text(encoding="utf8").strip())

for lang, file in [("Java", "LICENSE"), ("Python", "LICENSE.md")]:
    with ZipFile(root / (lang + ".zip")) as z:
        license_text = z.read(lang + "-master/" + file).decode().strip()
        assert "Permission is hereby granted" in license_text
        notices.append("https://github.com/TheAlgorithms/" + lang + "/tree/" +
                       z.comment.decode() + "\n" + license_text)
Path("apps/web/public/content-licenses.txt").write_bytes(
    ("\n\n".join(notices).replace("\r\n", "\n") + "\n").encode())
