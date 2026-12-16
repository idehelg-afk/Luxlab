#!/usr/bin/env python3
"""
LuxLab Content Pipeline (Stage 1)
Parses 5 source .docx question banks (1,091 tasks across 43 modules) into:
  - content/md/*.md          (5 clean structured Markdown banks)
  - content/json/questions.json
  - content/json/courses.json
Includes built-in strict validation (exits non-zero on any discrepancy).
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

import docx

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "docs" / "raw"
MD_DIR = ROOT / "content" / "md"
JSON_DIR = ROOT / "content" / "json"

STAGE_ORDER = ["theory", "recognition", "restoration", "trap"]
STAGE_LABELS_RU = {
    "theory": "Теория",
    "recognition": "Узнавание формул",
    "restoration": "Восстановление формул",
    "trap": "Формулы-ловушки",
}
TYPE_LABELS_RU = {
    "single_choice": "Один ответ",
    "multiple_choice": "Несколько ответов",
    "true_false": "Верно / неверно",
    "matching": "Соответствие",
    "ordering": "Порядок",
    "fill_blank": "Пропуск",
    "calculation": "Расчёт",
}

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

LINKED_SCENARIOS = {
    ("base", 10): "sc-01-photometry",
    ("formulas", 10): "sc-04-formulas",
    ("part2", 9): "sc-02-colorimetry",
    ("part3", 8): "sc-03-vision-norms",
    ("part4", 6): "sc-05-vision-models",
}

COURSE_META = [
    {
        "id": "base",
        "filename": "Светотехника_банк_80_заданий.docx",
        "md_filename": "01_bank_80_tasks.md",
        "title": "Курс 1: Базовая светотехника",
        "shortTitle": "База",
        "subtitle": "Фотометрия, излучение, оптика, фотоприёмники и шумы (интерактив)",
        "kind": "course",
    },
    {
        "id": "formulas",
        "filename": "Светотехника_тренажер_формул_180.docx",
        "md_filename": "02_formula_trainer_180.md",
        "title": "Тренажёр формул (База)",
        "shortTitle": "Формулы",
        "subtitle": "60 базовых формул в 3 этапах: узнавание, пропуск и ловушки",
        "kind": "trainer",
    },
    {
        "id": "part2",
        "filename": "Светотехника_часть_2_теория_и_формулы.docx",
        "md_filename": "03_part2_optics_colorimetry.md",
        "title": "Курс 2: Физиологическая оптика и колориметрия",
        "shortTitle": "Оптика и цвет",
        "subtitle": "Оптика глаза, функции зрения, системы КЗС, RGB, XYZ, CIELAB и CRI",
        "kind": "course",
    },
    {
        "id": "part3",
        "filename": "Светотехника_часть_3_теория_и_формулы.docx",
        "md_filename": "04_part3_color_vision_soi.md",
        "title": "Курс 3: Цветовое зрение и СОИ",
        "shortTitle": "Зрение и СОИ",
        "subtitle": "Теории цветового зрения, контраст, адаптация и средства отображения",
        "kind": "course",
    },
    {
        "id": "part4",
        "filename": "Светотехника_часть_4_теория_и_формулы.docx",
        "md_filename": "05_part4_math_modeling.md",
        "title": "Курс 4: Матмоделирование зрительной системы",
        "shortTitle": "Матмодели ЗС",
        "subtitle": "Пороговое обнаружение, модели при малых и больших Lф, ММПЦЗ и опознавание",
        "kind": "course",
    },
]


def clean_ws(text: str) -> str:
    return re.sub(r"[ \t]+", " ", text).strip()


def match_option_by_text(answer: str, options: list[str], qid: str) -> str:
    target = clean_ws(answer)
    for opt in options:
        if opt == target:
            return opt
    target_lower = target.lower()
    for opt in options:
        if opt.lower() == target_lower:
            return opt
    # Strip trailing period fallback
    target_nop = target_lower.rstrip(".")
    for opt in options:
        if opt.lower().rstrip(".") == target_nop:
            return opt
    raise ValueError(f"[{qid}] Could not match answer {answer!r} against options {options!r}")


def split_key_and_explanation(body: str, qid: str) -> tuple[str, str]:
    """Split '<answer>. <explanation>' at the first sentence boundary."""
    m = re.search(r"\.\s+", body)
    if not m:
        raise ValueError(f"[{qid}] Could not split answer/explanation in {body!r}")
    ans = body[: m.start()].strip()
    expl = body[m.end() :].strip()
    if not ans or not expl:
        raise ValueError(f"[{qid}] Empty answer or explanation in {body!r}")
    return ans, expl


def parse_cyrillic_options(line: str, qid: str) -> tuple[list[str], dict[str, str]]:
    parts = re.split(r"(?:^|\t|\s{2,})(?=[АБВГ]\)\s)", line.strip())
    parts = [p.strip() for p in parts if p.strip()]
    options: list[str] = []
    letter_map: dict[str, str] = {}
    for p in parts:
        m = re.match(r"^([АБВГ])\)\s*(.+)$", p)
        if not m:
            raise ValueError(f"[{qid}] Malformed Cyrillic option: {p!r} in {line!r}")
        letter, val = m.group(1), clean_ws(m.group(2))
        options.append(val)
        letter_map[letter] = val
    if len(options) != 4:
        raise ValueError(f"[{qid}] Expected 4 Cyrillic options, got {len(options)}: {options!r}")
    return options, letter_map


def parse_bank_80(path: Path) -> tuple[list[dict[str, Any]], dict[int, str]]:
    doc = docx.Document(str(path))
    type_map = {
        "Один ответ": "single_choice",
        "Несколько ответов": "multiple_choice",
        "Верно / неверно": "true_false",
        "Соответствие": "matching",
        "Порядок": "ordering",
        "Пропуск": "fill_blank",
        "Расчёт": "calculation",
    }

    questions: list[dict[str, Any]] = []
    modules: dict[int, str] = {}
    current_mod_num = 0
    current_mod_title = ""

    paras = [p for p in doc.paragraphs if p.text.strip()]
    i = 0
    while i < len(paras):
        p = paras[i]
        text = p.text.strip()
        if p.style.name == "Heading 1":
            mh = re.match(r"^(\d{2})\s+(.+)$", text)
            if mh:
                current_mod_num = int(mh.group(1))
                current_mod_title = clean_ws(mh.group(2))
                modules[current_mod_num] = current_mod_title
            i += 1
            continue

        mq = re.match(r"^(\d{2}\.\d{2})\s+(.+?)\s+\[(.+?)\s*·\s*ур\.\s*(\d)\]\s*$", text)
        if not mq:
            i += 1
            continue

        qid = mq.group(1)
        prompt = clean_ws(mq.group(2))
        ru_type = clean_ws(mq.group(3))
        difficulty = int(mq.group(4))
        if ru_type not in type_map:
            raise ValueError(f"[{qid}] Unknown Russian type: {ru_type!r}")
        qtype = type_map[ru_type]

        if qtype == "fill_blank":
            stage = "restoration"
        elif qtype == "calculation":
            stage = "trap"
        else:
            stage = "theory"

        next_text = paras[i + 1].text.strip()
        opts_line = None
        if next_text.startswith("Ключ:"):
            key_line = next_text
            i += 2
        else:
            opts_line = next_text
            key_line = paras[i + 2].text.strip()
            i += 3

        if not key_line.startswith("Ключ:"):
            raise ValueError(f"[{qid}] Expected 'Ключ:' line, got {key_line!r}")

        ms = re.search(r"\((Сл\..+)\)\s*$", key_line)
        if not ms:
            raise ValueError(f"[{qid}] Missing slide citation in {key_line!r}")
        source_slide = clean_ws(ms.group(1))
        body = key_line[len("Ключ:") : ms.start()].strip()
        ans_raw, explanation = split_key_and_explanation(body, qid)

        item: dict[str, Any] = {
            "id": qid,
            "courseId": "base",
            "moduleNumber": current_mod_num,
            "moduleTitle": current_mod_title,
            "stage": stage,
            "difficulty": difficulty,
            "type": qtype,
            "prompt": prompt,
        }

        if qtype == "single_choice":
            assert opts_line is not None
            options, _ = parse_cyrillic_options(opts_line, qid)
            item["options"] = options
            item["correctAnswer"] = match_option_by_text(ans_raw, options, qid)

        elif qtype == "multiple_choice":
            assert opts_line is not None
            options, _ = parse_cyrillic_options(opts_line, qid)
            parts = [clean_ws(x) for x in ans_raw.split(";") if x.strip()]
            item["options"] = options
            item["correctAnswer"] = [match_option_by_text(x, options, qid) for x in parts]

        elif qtype == "true_false":
            options = ["Верно", "Неверно"]
            item["options"] = options
            item["correctAnswer"] = match_option_by_text(ans_raw, options, qid)

        elif qtype == "matching":
            assert opts_line is not None
            if " / " not in opts_line:
                raise ValueError(f"[{qid}] Matching options missing ' / ': {opts_line!r}")
            left_raw, right_raw = opts_line.split(" / ", 1)
            left_parts = [p.strip().rstrip(".") for p in left_raw.strip().rstrip(".").split(";") if p.strip()]
            right_parts = [p.strip().rstrip(".") for p in right_raw.strip().rstrip(".").split(";") if p.strip()]

            left_map: dict[str, str] = {}
            left_list: list[str] = []
            for lp in left_parts:
                ml = re.match(r"^(\d+)\.\s*(.+)$", lp)
                if not ml:
                    raise ValueError(f"[{qid}] Malformed matching left item: {lp!r}")
                val = clean_ws(ml.group(2))
                left_map[ml.group(1)] = val
                left_list.append(val)

            right_map: dict[str, str] = {}
            right_list: list[str] = []
            for rp in right_parts:
                mr = re.match(r"^([АБВГД])\.\s*(.+)$", rp)
                if not mr:
                    raise ValueError(f"[{qid}] Malformed matching right item: {rp!r}")
                val = clean_ws(mr.group(2))
                right_map[mr.group(1)] = val
                right_list.append(val)

            pairs = re.findall(r"(\d+)\s*[–—-]\s*([АБВГД])", ans_raw)
            if len(pairs) != len(left_list):
                raise ValueError(f"[{qid}] Matching pairs count mismatch: {ans_raw!r}")

            item["options"] = [f"L::{x}" for x in left_list] + [f"R::{x}" for x in right_list]
            item["correctAnswer"] = [f"{left_map[n]} => {right_map[l]}" for n, l in pairs]

        elif qtype == "ordering":
            assert opts_line is not None
            raw_items = [p.strip().rstrip(".") for p in opts_line.strip().rstrip(".").split(";") if p.strip()]
            omap: dict[str, str] = {}
            olist: list[str] = []
            for oi in raw_items:
                mo = re.match(r"^([АБВГДЕ])\.\s*(.+)$", oi)
                if not mo:
                    raise ValueError(f"[{qid}] Malformed ordering item: {oi!r}")
                val = clean_ws(mo.group(2))
                omap[mo.group(1)] = val
                olist.append(val)
            order_letters = re.findall(r"[АБВГДЕ]", ans_raw)
            if len(order_letters) != len(olist):
                raise ValueError(f"[{qid}] Ordering letters mismatch: {ans_raw!r}")
            item["options"] = olist
            item["correctAnswer"] = [omap[let] for let in order_letters]

        elif qtype in ("fill_blank", "calculation"):
            item["correctAnswer"] = ans_raw

        item["explanation"] = explanation
        item["sourceSlide"] = source_slide
        questions.append(item)

    return questions, modules


def parse_formulas_180(path: Path) -> tuple[list[dict[str, Any]], dict[int, str]]:
    doc = docx.Document(str(path))
    questions: list[dict[str, Any]] = []
    modules: dict[int, str] = {}

    current_mod_num = 0
    current_mod_title = ""
    current_stage = ""
    current_type = "single_choice"
    current_diff = 1

    paras = [p for p in doc.paragraphs if p.text.strip()]
    i = 0
    while i < len(paras):
        p = paras[i]
        style = p.style.name
        text = p.text.strip()

        if style == "Kicker":
            mk = re.search(r"МОДУЛЬ\s+(\d+)", text)
            if mk:
                current_mod_num = int(mk.group(1))
            i += 1
            continue

        if style == "Heading 1":
            current_mod_title = clean_ws(text)
            if current_mod_num:
                modules[current_mod_num] = current_mod_title
            i += 1
            continue

        if style == "Heading 2":
            if text.startswith("A."):
                current_stage, current_type, current_diff = "recognition", "single_choice", 1
            elif text.startswith("B."):
                current_stage, current_type, current_diff = "restoration", "fill_blank", 2
            elif text.startswith("C."):
                current_stage, current_type, current_diff = "trap", "single_choice", 3
            i += 1
            continue

        if style == "Question":
            mq = re.match(r"^(\d{2}\.\d{2})\s+(.+)$", text, re.DOTALL)
            if not mq:
                raise ValueError(f"[formulas] Malformed question: {text!r}")
            raw_id = mq.group(1)
            qid = f"F-{raw_id}"
            mod_num = int(raw_id.split(".")[0])
            if mod_num != current_mod_num:
                current_mod_num = mod_num
            modules.setdefault(mod_num, current_mod_title)
            prompt = clean_ws(mq.group(2))

            j = i + 1
            opt_lines: list[str] = []
            while j < len(paras) and paras[j].style.name == "Option":
                opt_lines.append(paras[j].text.strip())
                j += 1
            if j >= len(paras) or paras[j].style.name != "Feedback":
                raise ValueError(f"[{qid}] Missing Feedback paragraph")

            fb_text = paras[j].text.strip()
            options, letter_map = parse_cyrillic_options("\t".join(opt_lines), qid)

            ms = re.search(r"\((Сл\..+)\)\s*$", fb_text)
            if not ms:
                raise ValueError(f"[{qid}] Missing slide citation in feedback: {fb_text!r}")
            source_slide = clean_ws(ms.group(1))

            body = fb_text[: ms.start()].strip()
            mk_fb = re.match(r"^Ключ:\s*([АБВГ])\)\s*(.+)$", body)
            if not mk_fb:
                raise ValueError(f"[{qid}] Malformed feedback key: {body!r}")
            ans_letter = mk_fb.group(1)
            rest = mk_fb.group(2).strip()
            correct_val = letter_map[ans_letter]

            # Remove leading "<correct_val>." from rest to get clean explanation
            if rest.startswith(correct_val):
                explanation = rest[len(correct_val) :].lstrip(". ").strip()
            else:
                # Fallback: split at first '. '
                _, explanation = split_key_and_explanation(rest, qid)

            if not explanation:
                explanation = f"Верное соотношение: {correct_val}."

            questions.append(
                {
                    "id": qid,
                    "courseId": "formulas",
                    "moduleNumber": current_mod_num,
                    "moduleTitle": modules[current_mod_num],
                    "stage": current_stage,
                    "difficulty": current_diff,
                    "type": current_type,
                    "prompt": prompt,
                    "options": options,
                    "correctAnswer": correct_val,
                    "explanation": explanation,
                    "sourceSlide": source_slide,
                }
            )
            i = j + 1
            continue

        i += 1

    return questions, modules


def parse_part2(path: Path) -> tuple[list[dict[str, Any]], dict[int, str]]:
    doc = docx.Document(str(path))
    questions: list[dict[str, Any]] = []
    modules: dict[int, str] = {}

    current_mod_num = 0
    current_mod_title = ""
    current_stage = ""
    current_type = "single_choice"
    current_diff = 1

    for p in doc.paragraphs:
        text = p.text.strip()
        if not text:
            continue
        style = p.style.name

        if style == "Heading 1":
            mh = re.match(r"^(\d{2})\s+(.+)$", text)
            if mh:
                current_mod_num = int(mh.group(1))
                current_mod_title = clean_ws(mh.group(2))
                modules[current_mod_num] = current_mod_title
            continue

        if style == "Heading 2":
            if text.startswith("Т."):
                current_stage, current_type, current_diff = "theory", "single_choice", 1
            elif text.startswith("Ф."):
                current_stage, current_type, current_diff = "recognition", "single_choice", 1
            elif text.startswith("В."):
                current_stage, current_type, current_diff = "restoration", "fill_blank", 2
            elif text.startswith("Л."):
                current_stage, current_type, current_diff = "trap", "single_choice", 3
            continue

        if style == "Question":
            lines = [ln.strip() for ln in text.split("\n") if ln.strip()]
            mq = re.match(r"^(M\d{2}-[ТФВЛ]\d{2})\s+(.+)$", lines[0])
            if not mq:
                raise ValueError(f"[part2] Malformed question header: {lines[0]!r}")
            qid = mq.group(1)
            prompt_lines = [clean_ws(mq.group(2))]

            options: list[str] = []
            letter_map: dict[str, str] = {}
            key_line = ""

            for ln in lines[1:]:
                if ln.startswith("Ключ:"):
                    key_line = ln
                    break
                mo = re.match(r"^([A-D])\.\s+(.+)$", ln)
                if mo:
                    val = clean_ws(mo.group(2))
                    letter_map[mo.group(1)] = val
                    options.append(val)
                else:
                    prompt_lines.append(clean_ws(ln))

            if len(options) != 4 or not key_line:
                raise ValueError(f"[{qid}] Incomplete question block: opts={len(options)}, key={key_line!r}")

            mk = re.match(r"^Ключ:\s*([A-D])\s*•\s*(.+?)\s*\[([^\]]+)\]\s*$", key_line)
            if not mk:
                raise ValueError(f"[{qid}] Malformed key line: {key_line!r}")

            ans_letter = mk.group(1)
            explanation = clean_ws(mk.group(2))
            source_slide = clean_ws(mk.group(3))

            questions.append(
                {
                    "id": qid,
                    "courseId": "part2",
                    "moduleNumber": current_mod_num,
                    "moduleTitle": current_mod_title,
                    "stage": current_stage,
                    "difficulty": current_diff,
                    "type": current_type,
                    "prompt": "\n".join(prompt_lines),
                    "options": options,
                    "correctAnswer": letter_map[ans_letter],
                    "explanation": explanation,
                    "sourceSlide": source_slide,
                }
            )

    return questions, modules


def parse_part3(path: Path) -> tuple[list[dict[str, Any]], dict[int, str]]:
    doc = docx.Document(str(path))
    questions: list[dict[str, Any]] = []
    modules: dict[int, str] = {}

    current_mod_num = 0
    current_mod_title = ""
    current_stage = ""
    current_type = "single_choice"
    current_diff = 1

    paras = [p for p in doc.paragraphs if p.text.strip()]
    i = 0
    while i < len(paras):
        p = paras[i]
        text = p.text.strip()
        style = p.style.name

        if style == "Heading 1":
            mh = re.match(r"^(\d+)\.\s+(.+)$", text)
            if mh:
                current_mod_num = int(mh.group(1))
                current_mod_title = clean_ws(mh.group(2))
                modules[current_mod_num] = current_mod_title
            i += 1
            continue

        if style == "Heading 2":
            if text == "Теория":
                current_stage, current_type, current_diff = "theory", "single_choice", 1
            elif text == "Узнавание формул":
                current_stage, current_type, current_diff = "recognition", "single_choice", 1
            elif text == "Восстановление формул":
                current_stage, current_type, current_diff = "restoration", "fill_blank", 2
            elif text == "Формулы-ловушки":
                current_stage, current_type, current_diff = "trap", "single_choice", 3
            i += 1
            continue

        mq = re.match(r"^(III-\d{2}-\d{3})\s+(.+)$", text)
        if mq:
            qid = mq.group(1)
            prompt = clean_ws(mq.group(2))
            options: list[str] = []
            letter_map: dict[str, str] = {}
            for k in range(1, 5):
                opt_text = paras[i + k].text.strip()
                mo = re.match(r"^([A-D])\.\s+(.+)$", opt_text)
                if not mo:
                    raise ValueError(f"[{qid}] Malformed option +{k}: {opt_text!r}")
                val = clean_ws(mo.group(2))
                letter_map[mo.group(1)] = val
                options.append(val)

            ans_line = paras[i + 5].text.strip()
            ma = re.match(r"^Ответ:\s*([A-D])\s*\|\s*(.+)$", ans_line)
            if not ma:
                raise ValueError(f"[{qid}] Malformed answer line: {ans_line!r}")
            ans_letter = ma.group(1)
            source_slide = clean_ws(ma.group(2))
            explanation = clean_ws(paras[i + 6].text.strip())

            questions.append(
                {
                    "id": qid,
                    "courseId": "part3",
                    "moduleNumber": current_mod_num,
                    "moduleTitle": current_mod_title,
                    "stage": current_stage,
                    "difficulty": current_diff,
                    "type": current_type,
                    "prompt": prompt,
                    "options": options,
                    "correctAnswer": letter_map[ans_letter],
                    "explanation": explanation,
                    "sourceSlide": source_slide,
                }
            )
            i += 7
            continue

        i += 1

    return questions, modules


def parse_part4(path: Path) -> tuple[list[dict[str, Any]], dict[int, str]]:
    doc = docx.Document(str(path))
    questions: list[dict[str, Any]] = []
    modules: dict[int, str] = {}

    current_mod_num = 0
    current_mod_title = ""
    current_stage = ""
    current_type = "single_choice"
    current_diff = 1

    paras = [p for p in doc.paragraphs if p.text.strip()]
    i = 0
    while i < len(paras):
        p = paras[i]
        text = p.text.strip()
        style = p.style.name

        if style == "Heading 1":
            mh = re.match(r"^Модуль\s+(\d+)\.\s+(.+)$", text)
            if mh:
                current_mod_num = int(mh.group(1))
                current_mod_title = clean_ws(mh.group(2))
                modules[current_mod_num] = current_mod_title
            i += 1
            continue

        if style == "Heading 2":
            if text.startswith("A."):
                current_stage, current_type, current_diff = "theory", "single_choice", 1
            elif text.startswith("B."):
                current_stage, current_type, current_diff = "recognition", "single_choice", 1
            elif text.startswith("C."):
                current_stage, current_type, current_diff = "restoration", "fill_blank", 2
            elif text.startswith("D."):
                current_stage, current_type, current_diff = "trap", "single_choice", 3
            i += 1
            continue

        if style == "Question":
            mq = re.match(r"^(4-\d{2}-[ABCD]\d{2})\s+(.+)$", text, re.DOTALL)
            if not mq:
                raise ValueError(f"[part4] Malformed question: {text!r}")
            qid = mq.group(1)
            prompt = "\n".join(clean_ws(ln) for ln in mq.group(2).split("\n") if ln.strip())

            choices_text = paras[i + 1].text.strip()
            ans_text = paras[i + 2].text.strip()
            src_text = paras[i + 3].text.strip()

            raw_parts = re.split(r"(?:^|[\n\t])(?=[A-D]\.\s)", choices_text)
            raw_parts = [rp.strip() for rp in raw_parts if rp.strip()]
            options: list[str] = []
            letter_map: dict[str, str] = {}
            for rp in raw_parts:
                mo = re.match(r"^([A-D])\.\s+(.+)$", rp, re.DOTALL)
                if not mo:
                    raise ValueError(f"[{qid}] Malformed choice: {rp!r}")
                val = clean_ws(mo.group(2))
                letter_map[mo.group(1)] = val
                options.append(val)
            if len(options) != 4:
                raise ValueError(f"[{qid}] Expected 4 choices, got {len(options)}: {choices_text!r}")

            ma = re.match(r"^Ответ:\s*([A-D])\.\s*(.+)$", ans_text, re.DOTALL)
            if not ma:
                raise ValueError(f"[{qid}] Malformed answer: {ans_text!r}")
            ans_letter = ma.group(1)
            explanation = clean_ws(ma.group(2))

            ms = re.match(r"^Источник:\s*(.+?)\.?\s*$", src_text)
            if not ms:
                raise ValueError(f"[{qid}] Malformed source: {src_text!r}")
            source_slide = clean_ws(ms.group(1))

            questions.append(
                {
                    "id": qid,
                    "courseId": "part4",
                    "moduleNumber": current_mod_num,
                    "moduleTitle": current_mod_title,
                    "stage": current_stage,
                    "difficulty": current_diff,
                    "type": current_type,
                    "prompt": prompt,
                    "options": options,
                    "correctAnswer": letter_map[ans_letter],
                    "explanation": explanation,
                    "sourceSlide": source_slide,
                }
            )
            i += 4
            continue

        i += 1

    return questions, modules


def render_course_markdown(
    meta: dict[str, Any],
    questions: list[dict[str, Any]],
    modules: dict[int, str],
) -> str:
    lines: list[str] = [
        f"# {meta['title']}",
        "",
        f"> {meta['subtitle']}  ",
        f"> Источник: `docs/raw/{meta['filename']}` · Модулей: **{len(modules)}** · Заданий: **{len(questions)}**",
        "",
    ]

    by_mod: dict[int, list[dict[str, Any]]] = {}
    for q in questions:
        by_mod.setdefault(q["moduleNumber"], []).append(q)

    for mnum in sorted(modules.keys()):
        mtitle = modules[mnum]
        m_qs = by_mod.get(mnum, [])
        lines.append(f"## Модуль {mnum:02d}. {mtitle}")
        lines.append("")
        lines.append(f"_Заданий в модуле: {len(m_qs)}_")
        lines.append("")

        last_stage = None
        for q in m_qs:
            if q["stage"] != last_stage:
                last_stage = q["stage"]
                lines.append(f"### Этап: {STAGE_LABELS_RU[last_stage]} (`{last_stage}`)")
                lines.append("")

            tlabel = TYPE_LABELS_RU[q["type"]]
            lines.append(f"#### `{q['id']}` — {tlabel} (ур. {q['difficulty']})")
            lines.append("")
            for pline in q["prompt"].split("\n"):
                lines.append(pline)
            lines.append("")

            opts = q.get("options")
            if opts:
                if q["type"] == "matching":
                    lefts = [o[3:] for o in opts if o.startswith("L::")]
                    rights = [o[3:] for o in opts if o.startswith("R::")]
                    lines.append("**Левый столбец:**")
                    for idx, val in enumerate(lefts, 1):
                        lines.append(f"- {idx}. {val}")
                    lines.append("")
                    lines.append("**Правый столбец:**")
                    for idx, val in enumerate(rights, 1):
                        lines.append(f"- {chr(ord('А') + idx - 1)}. {val}")
                    lines.append("")
                else:
                    for opt in opts:
                        lines.append(f"- {opt}")
                    lines.append("")

            ans = q["correctAnswer"]
            ans_str = "; ".join(ans) if isinstance(ans, list) else ans
            lines.append(f"**Ключ:** {ans_str}")
            lines.append(f"**Пояснение:** {q['explanation']}")
            lines.append(f"**Источник:** `{q['sourceSlide']}`")
            lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def validate_all(questions: list[dict[str, Any]], courses: list[dict[str, Any]]) -> None:
    if len(questions) != 1091:
        raise AssertionError(f"Expected 1091 questions, got {len(questions)}")

    counts = Counter(q["courseId"] for q in questions)
    if dict(counts) != EXPECTED_COURSE_COUNTS:
        raise AssertionError(f"Course count mismatch: {dict(counts)} != {EXPECTED_COURSE_COUNTS}")

    seen_ids: set[str] = set()
    pos_letters = {"A", "B", "C", "D", "А", "Б", "В", "Г"}
    prefix_re = re.compile(r"^(?:[A-D]\.\s+|[А-Г]\)\s+|\d+[\.\)]\s+)")

    for q in questions:
        qid = q["id"]
        if qid in seen_ids:
            raise AssertionError(f"Duplicate id: {qid}")
        seen_ids.add(qid)

        for field in ("moduleTitle", "prompt", "explanation", "sourceSlide"):
            if not q.get(field) or not str(q[field]).strip():
                raise AssertionError(f"Empty {field} on {qid}")

        qtype = q["type"]
        ans = q["correctAnswer"]
        opts = q.get("options")

        if qtype == "single_choice":
            if not opts or ans not in opts or ans in pos_letters:
                raise AssertionError(f"Invalid single_choice on {qid}: {ans!r} vs {opts!r}")
            for o in opts:
                if prefix_re.match(o):
                    raise AssertionError(f"Prefix not stripped on {qid}: {o!r}")
        elif qtype == "multiple_choice":
            if not opts or not isinstance(ans, list) or len(ans) < 2:
                raise AssertionError(f"Invalid multiple_choice on {qid}")
            for a in ans:
                if a not in opts or a in pos_letters:
                    raise AssertionError(f"Invalid multiple_choice item on {qid}: {a!r}")
        elif qtype == "true_false":
            if opts != ["Верно", "Неверно"] or ans not in {"Верно", "Неверно"}:
                raise AssertionError(f"Invalid true_false on {qid}")
        elif qtype == "matching":
            lefts = [o[3:] for o in opts if o.startswith("L::")]
            rights = [o[3:] for o in opts if o.startswith("R::")]
            if len(lefts) + len(rights) != len(opts) or len(ans) != len(lefts):
                raise AssertionError(f"Invalid matching structure on {qid}")
            for pair in ans:
                l, r = pair.split(" => ", 1)
                if l not in lefts or r not in rights:
                    raise AssertionError(f"Invalid matching pair on {qid}: {pair!r}")
        elif qtype == "ordering":
            if set(ans) != set(opts) or len(ans) != len(opts):
                raise AssertionError(f"Invalid ordering on {qid}")
        elif qtype == "fill_blank":
            if not isinstance(ans, str) or not ans.strip():
                raise AssertionError(f"Invalid fill_blank on {qid}")
            if opts is not None and ans not in opts:
                raise AssertionError(f"fill_blank answer not in options on {qid}: {ans!r}")
        elif qtype == "calculation":
            if not isinstance(ans, str) or not ans.strip():
                raise AssertionError(f"Invalid calculation on {qid}")

    total_modules = sum(len(c["modules"]) for c in courses)
    if len(courses) != 5 or total_modules != 43:
        raise AssertionError(f"Courses/modules mismatch: {len(courses)} courses, {total_modules} modules")


def main() -> int:
    MD_DIR.mkdir(parents=True, exist_ok=True)
    JSON_DIR.mkdir(parents=True, exist_ok=True)

    parsers = {
        "base": parse_bank_80,
        "formulas": parse_formulas_180,
        "part2": parse_part2,
        "part3": parse_part3,
        "part4": parse_part4,
    }

    all_questions: list[dict[str, Any]] = []
    courses: list[dict[str, Any]] = []

    for meta in COURSE_META:
        cid = meta["id"]
        src_path = RAW_DIR / meta["filename"]
        if not src_path.is_file():
            raise FileNotFoundError(f"Source docx not found: {src_path}")

        qs, mod_titles = parsers[cid](src_path)
        all_questions.extend(qs)

        # Write structured Markdown
        md_text = render_course_markdown(meta, qs, mod_titles)
        (MD_DIR / meta["md_filename"]).write_text(md_text, encoding="utf-8")

        # Build course tree entry
        mod_entries = []
        for mnum in sorted(mod_titles.keys()):
            m_qs = [q for q in qs if q["moduleNumber"] == mnum]
            present_stages = [s for s in STAGE_ORDER if any(q["stage"] == s for q in m_qs)]
            mod_entry: dict[str, Any] = {
                "moduleNumber": mnum,
                "title": mod_titles[mnum],
                "questionCount": len(m_qs),
                "stages": present_stages,
            }
            linked = LINKED_SCENARIOS.get((cid, mnum))
            if linked:
                mod_entry["linkedScenarioId"] = linked
            mod_entries.append(mod_entry)

        courses.append(
            {
                "id": cid,
                "title": meta["title"],
                "shortTitle": meta["shortTitle"],
                "subtitle": meta["subtitle"],
                "kind": meta["kind"],
                "totalQuestions": len(qs),
                "modules": mod_entries,
            }
        )

    validate_all(all_questions, courses)

    (JSON_DIR / "questions.json").write_text(
        json.dumps(all_questions, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    (JSON_DIR / "courses.json").write_text(
        json.dumps(courses, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    by_course = Counter(q["courseId"] for q in all_questions)
    by_type = Counter(q["type"] for q in all_questions)
    by_stage = Counter(q["stage"] for q in all_questions)
    print(f"Parsed {len(all_questions)} questions across {sum(len(c['modules']) for c in courses)} modules.")
    print("By course:", dict(by_course))
    print("By type:", dict(by_type))
    print("By stage:", dict(by_stage))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
