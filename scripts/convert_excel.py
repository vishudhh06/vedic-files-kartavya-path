import json
import os
import re
import pandas as pd

excel_path = "../Kartavya.xlsx" if os.path.exists("../Kartavya.xlsx") else "Kartavya.xlsx"
output_dir = "data"
os.makedirs(output_dir, exist_ok=True)
output_path = os.path.join(output_dir, "libraryData.json")

xls = pd.ExcelFile(excel_path)
records = []
entry_id = 1

SKIP_EXACT = {
    "home", "topic", "no.", "sr.", "sr no", "point", "reference",
    "notes", "note", "link", "link 1", "link 2", "links",
    "slock", "shloka", "period", "index", "nan", "none", "-"
}
SKIP_PHRASES = [
    "जय श्री राम",
    "आप सब का स्वागत",
    "निःशुल्क है",
    "एक रुपया भी मांगे"
]

def clean_val(v):
    if pd.isna(v):
        return ""
    s = str(v).strip()
    return "" if s.lower() in ("nan", "none") else s

def is_noise(s):
    low = s.lower().strip()
    if not low or low in SKIP_EXACT:
        return True
    if re.match(r"^\d+[\)\.]?$", low):
        return True
    return any(p in s for p in SKIP_PHRASES)

def map_domain(sheet_name):
    low = sheet_name.strip().lower()
    if "sanatan" in low:
        return "Vedic & Sanatan Corpus"
    if "buddh" in low:
        return "Buddhism & Shramana"
    if "islam" in low:
        return "Islamic Primary Texts"
    if "christian" in low:
        return "Christian & Biblical Texts"
    if "history" in low:
        return "Indian History & Reformers"
    if "archeolog" in low or "archaeolog" in low:
        return "Archaeology & Epigraphy"
    return sheet_name.strip()

def classify_school(domain, topic, subtopic, text):
    blob = f"{domain} {topic} {subtopic} {text}".lower()
    if "ambedkar" in blob or "अम्बेडकर" in blob or "अंबेडकर" in blob:
        return "Dr. B. R. Ambedkar Studies"
    if "phule" in blob or "periyar" in blob or "bhagat singh" in blob or "भगत सिंह" in blob:
        return "19th–20th Century Social Thinkers"
    if "arya samaj" in blob or "dayanand" in blob or "satyarth" in blob:
        return "Arya Samaj & Vedic Reform"
    if "shankaracharya" in blob or "advaita" in blob:
        return "Advaita Vedanta"
    if "ramanujacharya" in blob or "vishishtadvaita" in blob:
        return "Vishishtadvaita Vedanta"
    if "prabhupad" in blob or "gaudiya" in blob:
        return "Gaudiya Vaishnavism"
    if "manusmriti" in blob or "मनुस्मृति" in blob or "smriti" in blob or "स्मृति" in blob:
        return "Dharmashastra & Smriti"
    if "rigveda" in blob or "samaveda" in blob or "yajurveda" in blob or "atharvaveda" in blob or "वेद" in blob or "upanishad" in blob or "उपनिषद्" in blob:
        return "Vedic Samhitas & Upanishads"
    if "mahabharata" in blob or "महाभारत" in blob or "gita" in blob or "गीता" in blob or "ramayana" in blob or "रामायण" in blob:
        return "Itihasa & Epics"
    if "dhammapada" in blob or "nikaya" in blob or "jataka" in blob or "lalitavistara" in blob or "lankavatara" in blob or "milinda" in blob:
        return "Pali & Sanskrit Buddhist Canon"
    if "quran" in blob or "hadith" in blob or "dawud" in blob or "bukhari" in blob:
        return "Quran & Hadith"
    if "genesis" in blob or "testament" in blob or "bible" in blob:
        return "Old & New Testament"
    if "chalcolithic" in blob or "pleistocene" in blob or "अभिलेख" in blob or "पांडुलिपि" in blob:
        return "Archaeological & Epigraphic Sources"
    return domain

for sheet in xls.sheet_names:
    if sheet.strip().lower() == "index":
        continue

    domain = map_domain(sheet)
    df = pd.read_excel(xls, sheet_name=sheet, header=None)

    current_topic = "General Topics"
    current_subtopic = ""
    col_map = {}

    for _, row in df.iterrows():
        cells = [clean_val(v) for v in row.tolist()]
        non_empty = [(i, v) for i, v in enumerate(cells) if v]
        if not non_empty:
            continue

        row_low = [v.lower() for _, v in non_empty]
        if "point" in row_low or ("reference" in row_low and ("notes" in row_low or "link" in row_low)):
            col_map = {}
            for i, v in non_empty:
                low = v.lower()
                if "point" in low:
                    col_map["point"] = i
                elif "reference" in low:
                    col_map["reference"] = i
                elif "note" in low:
                    col_map["notes"] = i
                elif "slock" in low or "shlok" in low:
                    col_map["shloka"] = i
                elif "period" in low:
                    col_map["period"] = i
            continue

        col_b = cells[1] if len(cells) > 1 else ""
        col_d = cells[3] if len(cells) > 3 else ""

        if col_b and not col_d and not is_noise(col_b) and not re.match(r"^\d+\.", col_b):
            current_topic = col_b
            current_subtopic = ""
            continue

        if col_d and (col_d.startswith("*||") or col_d.startswith("||")):
            sub = re.sub(r"[\*\|]+", "", col_d).strip()
            if sub:
                current_subtopic = sub
            continue

        if len(non_empty) == 1 and non_empty[0][0] == 3 and len(col_d) < 85 and "http" not in col_d and not is_noise(col_d):
            current_subtopic = col_d
            continue

        point_text = ""
        citation = ""
        notes = []
        shlokas = []
        links = []
        period = ""

        for i, v in non_empty:
            if is_noise(v):
                continue
            found_urls = re.findall(r"(https?://[^\s]+)", v)
            if found_urls:
                links.extend(found_urls)
                rem = re.sub(r"(https?://[^\s]+)", "", v).strip()
                if rem and not is_noise(rem):
                    notes.append(rem)
                continue

            if i == col_map.get("point"):
                point_text = v
            elif i == col_map.get("reference"):
                citation = v
            elif i == col_map.get("period"):
                period = v
            elif i == col_map.get("shloka") or "॥" in v or "ऽ" in v:
                shlokas.append(v)
            elif i == col_map.get("notes"):
                notes.append(v)
            else:
                if not point_text and i >= 2:
                    point_text = v
                elif not citation and (v.startswith("[") or ":-" in v):
                    citation = v
                else:
                    notes.append(v)

        if not point_text and not links and not shlokas:
            continue

        title = point_text if point_text else (current_subtopic or current_topic)
        school = classify_school(domain, current_topic, current_subtopic, f"{title} {citation} {' '.join(notes)}")

        has_dev = bool(re.search(r"[\u0900-\u097F]", f"{title} {' '.join(shlokas)}"))
        has_eng = bool(re.search(r"[a-zA-Z]{4,}", f"{title} {citation}"))
        lang = "Sanskrit / Hindi" if (shlokas and has_dev) else ("Hindi & English" if (has_dev and has_eng) else ("Hindi" if has_dev else "English"))

        records.append({
            "id": entry_id,
            "domain": domain,
            "school": school,
            "topic": current_topic,
            "subtopic": current_subtopic,
            "title": title,
            "citation": citation,
            "period": period,
            "language": lang,
            "shlokas": list(dict.fromkeys(shlokas)),
            "notes": list(dict.fromkeys(notes)),
            "links": list(dict.fromkeys(links)),
        })
        entry_id += 1

with open(output_path, "w", encoding="utf-8") as f:
    json.dump(records, f, ensure_ascii=False, indent=2)

print(f"Exported {len(records)} clean records to {output_path}")