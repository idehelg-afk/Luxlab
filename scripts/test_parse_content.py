import json
import re
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MD_DIR = ROOT / "content" / "md"
JSON_DIR = ROOT / "content" / "json"

EXPECTED_MD_FILES = [
    "01_bank_80_tasks.md",
    "02_formula_trainer_180.md",
    "03_part2_optics_colorimetry.md",
    "04_part3_color_vision_soi.md",
    "05_part4_math_modeling.md",
]

EXPECTED_COURSE_COUNTS = {
    "base": 80,
    "formulas": 180,
    "part2": 273,
    "part3": 269,
    "part4": 289,
}

EXPECTED_MODULE_COUNTS = {
    "base": 10,
    "formulas": 10,
    "part2": 9,
    "part3": 8,
    "part4": 6,
}

VALID_STAGES = {"theory", "recognition", "restoration", "trap"}
VALID_DIFFICULTIES = {1, 2, 3}
VALID_TYPES = {
    "single_choice",
    "multiple_choice",
    "true_false",
    "matching",
    "ordering",
    "fill_blank",
    "calculation",
}

OPTION_PREFIX_RE = re.compile(r"^(?:[A-D]\.\s+|[А-Г]\)\s+|\d+[\.\)]\s+)")
POSITION_LETTERS = {"A", "B", "C", "D", "А", "Б", "В", "Г"}


class TestParseContent(unittest.TestCase):
    def test_markdown_files_exist_and_non_empty(self):
        for filename in EXPECTED_MD_FILES:
            path = MD_DIR / filename
            self.assertTrue(path.is_file(), f"Missing markdown file: {path}")
            text = path.read_text(encoding="utf-8")
            self.assertGreater(len(text.strip()), 500, f"Markdown file too short: {filename}")
            self.assertIn("# ", text, f"Missing top-level heading in {filename}")

    def test_questions_json_totals_and_distribution(self):
        q_path = JSON_DIR / "questions.json"
        self.assertTrue(q_path.is_file(), f"Missing {q_path}")
        questions = json.loads(q_path.read_text(encoding="utf-8"))
        self.assertIsInstance(questions, list)
        self.assertEqual(len(questions), 1091, f"Expected 1091 questions, got {len(questions)}")

        counts = Counter(q["courseId"] for q in questions)
        self.assertEqual(dict(counts), EXPECTED_COURSE_COUNTS)

    def test_questions_schema_and_answer_integrity(self):
        questions = json.loads((JSON_DIR / "questions.json").read_text(encoding="utf-8"))
        seen_ids = set()

        for q in questions:
            qid = q.get("id")
            self.assertIsInstance(qid, str)
            self.assertTrue(qid.strip(), "Empty question id")
            self.assertNotIn(qid, seen_ids, f"Duplicate question id: {qid}")
            seen_ids.add(qid)

            course_id = q.get("courseId")
            self.assertIn(course_id, EXPECTED_COURSE_COUNTS, f"Invalid courseId on {qid}: {course_id}")
            if course_id == "formulas":
                self.assertTrue(qid.startswith("F-"), f"Formulas id must start with 'F-': {qid}")

            mod_num = q.get("moduleNumber")
            self.assertIsInstance(mod_num, int, f"moduleNumber not int on {qid}")
            self.assertGreaterEqual(mod_num, 1, f"moduleNumber < 1 on {qid}")
            self.assertLessEqual(mod_num, EXPECTED_MODULE_COUNTS[course_id], f"moduleNumber out of range on {qid}")

            for field in ("moduleTitle", "prompt", "explanation", "sourceSlide"):
                val = q.get(field)
                self.assertIsInstance(val, str, f"{field} must be str on {qid}")
                self.assertTrue(val.strip(), f"Empty {field} on {qid}")

            stage = q.get("stage")
            self.assertIn(stage, VALID_STAGES, f"Invalid stage on {qid}: {stage}")

            difficulty = q.get("difficulty")
            self.assertIn(difficulty, VALID_DIFFICULTIES, f"Invalid difficulty on {qid}: {difficulty}")

            qtype = q.get("type")
            self.assertIn(qtype, VALID_TYPES, f"Invalid type on {qid}: {qtype}")

            ans = q.get("correctAnswer")
            options = q.get("options")

            if qtype == "single_choice":
                self.assertIsInstance(options, list, f"single_choice missing options on {qid}")
                self.assertGreaterEqual(len(options), 2, f"Too few options on {qid}")
                for opt in options:
                    self.assertIsInstance(opt, str)
                    self.assertTrue(opt.strip(), f"Empty option on {qid}")
                    self.assertIsNone(
                        OPTION_PREFIX_RE.match(opt),
                        f"Uncleaned option prefix on {qid}: {opt!r}",
                    )
                self.assertIsInstance(ans, str, f"single_choice correctAnswer must be str on {qid}")
                self.assertNotIn(
                    ans,
                    POSITION_LETTERS,
                    f"single_choice correctAnswer looks like a position letter on {qid}: {ans!r}",
                )
                self.assertIn(ans, options, f"single_choice correctAnswer not in options on {qid}: {ans!r} vs {options!r}")

            elif qtype == "multiple_choice":
                self.assertIsInstance(options, list, f"multiple_choice missing options on {qid}")
                self.assertGreaterEqual(len(options), 2, f"Too few options on {qid}")
                for opt in options:
                    self.assertIsInstance(opt, str)
                    self.assertTrue(opt.strip(), f"Empty option on {qid}")
                    self.assertIsNone(
                        OPTION_PREFIX_RE.match(opt),
                        f"Uncleaned option prefix on {qid}: {opt!r}",
                    )
                self.assertIsInstance(ans, list, f"multiple_choice correctAnswer must be list on {qid}")
                self.assertGreaterEqual(len(ans), 2, f"multiple_choice needs >=2 correct answers on {qid}")
                for item in ans:
                    self.assertIsInstance(item, str)
                    self.assertNotIn(
                        item,
                        POSITION_LETTERS,
                        f"multiple_choice answer looks like a position letter on {qid}: {item!r}",
                    )
                    self.assertIn(item, options, f"multiple_choice item not in options on {qid}: {item!r} vs {options!r}")

            elif qtype == "true_false":
                self.assertEqual(options, ["Верно", "Неверно"], f"Unexpected true_false options on {qid}")
                self.assertIn(ans, {"Верно", "Неверно"}, f"Invalid true_false answer on {qid}: {ans!r}")

            elif qtype == "matching":
                self.assertIsInstance(options, list, f"matching missing options on {qid}")
                left_items = [o[3:] for o in options if isinstance(o, str) and o.startswith("L::")]
                right_items = [o[3:] for o in options if isinstance(o, str) and o.startswith("R::")]
                self.assertEqual(
                    len(left_items) + len(right_items),
                    len(options),
                    f"All matching options must start with L:: or R:: on {qid}",
                )
                self.assertGreaterEqual(len(left_items), 2, f"Too few L:: items on {qid}")
                self.assertGreaterEqual(len(right_items), 2, f"Too few R:: items on {qid}")
                self.assertIsInstance(ans, list, f"matching correctAnswer must be list on {qid}")
                self.assertEqual(len(ans), len(left_items), f"matching pair count mismatch on {qid}")
                for pair in ans:
                    self.assertIsInstance(pair, str)
                    self.assertIn(" => ", pair, f"matching pair missing ' => ' on {qid}: {pair!r}")
                    left, right = pair.split(" => ", 1)
                    self.assertIn(left, left_items, f"matching left not in options on {qid}: {left!r}")
                    self.assertIn(right, right_items, f"matching right not in options on {qid}: {right!r}")

            elif qtype == "ordering":
                self.assertIsInstance(options, list, f"ordering missing options on {qid}")
                self.assertGreaterEqual(len(options), 3, f"Too few ordering options on {qid}")
                for opt in options:
                    self.assertIsNone(
                        OPTION_PREFIX_RE.match(opt),
                        f"Uncleaned ordering option prefix on {qid}: {opt!r}",
                    )
                self.assertIsInstance(ans, list, f"ordering correctAnswer must be list on {qid}")
                self.assertEqual(len(ans), len(options), f"ordering length mismatch on {qid}")
                self.assertEqual(set(ans), set(options), f"ordering items mismatch on {qid}")

            elif qtype == "fill_blank":
                self.assertIsInstance(ans, str, f"fill_blank correctAnswer must be str on {qid}")
                self.assertTrue(ans.strip(), f"Empty fill_blank answer on {qid}")
                if options is not None:
                    self.assertIsInstance(options, list)
                    self.assertGreaterEqual(len(options), 2, f"Too few fill_blank options on {qid}")
                    for opt in options:
                        self.assertIsNone(
                            OPTION_PREFIX_RE.match(opt),
                            f"Uncleaned fill_blank option prefix on {qid}: {opt!r}",
                        )
                    self.assertIn(ans, options, f"fill_blank answer not in options on {qid}: {ans!r} vs {options!r}")

            elif qtype == "calculation":
                self.assertIsInstance(ans, str, f"calculation correctAnswer must be str on {qid}")
                self.assertTrue(ans.strip(), f"Empty calculation answer on {qid}")

    def test_courses_json_structure_and_consistency(self):
        c_path = JSON_DIR / "courses.json"
        self.assertTrue(c_path.is_file(), f"Missing {c_path}")
        courses = json.loads(c_path.read_text(encoding="utf-8"))
        questions = json.loads((JSON_DIR / "questions.json").read_text(encoding="utf-8"))

        self.assertIsInstance(courses, list)
        self.assertEqual(len(courses), 5, f"Expected 5 courses, got {len(courses)}")

        course_ids = [c["id"] for c in courses]
        self.assertEqual(course_ids, ["base", "formulas", "part2", "part3", "part4"])

        total_modules = sum(len(c["modules"]) for c in courses)
        self.assertEqual(total_modules, 43, f"Expected 43 modules, got {total_modules}")

        by_course_module = {}
        stages_by_course_module = {}
        for q in questions:
            key = (q["courseId"], q["moduleNumber"])
            by_course_module[key] = by_course_module.get(key, 0) + 1
            stages_by_course_module.setdefault(key, set()).add(q["stage"])

        for c in courses:
            cid = c["id"]
            self.assertIn(c["kind"], {"course", "trainer"})
            for field in ("title", "shortTitle", "subtitle"):
                self.assertTrue(c.get(field, "").strip(), f"Empty {field} in course {cid}")

            self.assertEqual(len(c["modules"]), EXPECTED_MODULE_COUNTS[cid])
            mod_sum = 0
            for m in c["modules"]:
                mnum = m["moduleNumber"]
                self.assertTrue(m["title"].strip(), f"Empty module title in {cid} M{mnum}")
                expected_cnt = by_course_module.get((cid, mnum), 0)
                self.assertEqual(
                    m["questionCount"],
                    expected_cnt,
                    f"questionCount mismatch in {cid} M{mnum}: {m['questionCount']} != {expected_cnt}",
                )
                self.assertEqual(
                    set(m["stages"]),
                    stages_by_course_module.get((cid, mnum), set()),
                    f"stages mismatch in {cid} M{mnum}",
                )
                mod_sum += m["questionCount"]

            self.assertEqual(c["totalQuestions"], mod_sum)
            self.assertEqual(c["totalQuestions"], EXPECTED_COURSE_COUNTS[cid])


if __name__ == "__main__":
    unittest.main()
