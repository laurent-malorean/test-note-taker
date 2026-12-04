#!/usr/bin/env python3
"""Contrôles communs de la boîte à outils, indépendants de la stack du projet.

Implémente les contrôles décrits dans
developer/driven-development/development-workflow.md :

  vocabulary     aucun mot refusé de l'ontologie dans le dépôt
  traceability   identifiants des tests connus, chaque exigence a un critère,
                 critères et règles testables couverts par un test
                 (--strict : bloquant ; --write : génère les lignes « Test ») ;
                 seules les annotations des chemins de test (test_paths) comptent
  exceptions     chaque exception à un contrôle porte sa règle, son motif et,
                 si elle est temporaire, une date de réexamen ni dépassée ni à plus de 90 jours
  extract        génère l'extrait de spécification de chaque changement en cours
  decisions      index des décisions : chaque changement cité existe, une seule fois
  commit         vocabulary + traceability + exceptions + decisions + lignes « Test »
                 et extraits à jour, puis commandes du projet
  release        contrôles avant archivage d'un changement, dont le verdict du juge lié
                 à la révision jugée (--archive : archive ;
                 --decision : décision sans code, proposition seule)

Python 3.9+, bibliothèque standard uniquement.
Configuration : toolbox-checks.json à la racine du projet (test_paths obligatoire
dès que le projet a une spécification ou une règle).
"""
import argparse
import datetime
import fnmatch
import json
import os
import re
import shutil
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

CONFIG_NAME = "toolbox-checks.json"
DEFAULT_EXCLUDE_DIRS = {
    ".git", ".hg", ".svn", "node_modules", "vendor", "dist", "build", "target",
    ".venv", "venv", "__pycache__", ".next", ".nuxt", "coverage", ".idea", ".vscode",
}
MAX_FILE_SIZE = 2_000_000

ID = r"[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+"
ID_RE = re.compile(rf"^{ID}$")
REQUIREMENT_HEADING = re.compile(rf"^###\s+({ID})\s*$")
CRITERION_HEADING = re.compile(rf"^#####\s+({ID})\s*$")
ANNOTATION = re.compile(rf"@(spec|rule)\s+({ID})")
CLARIFY = re.compile(r"À clarifier\s*:", re.IGNORECASE)
TEST_LINE = re.compile(r"^\s*-\s*Test\s*:")
UNCHECKED_TASK = re.compile(r"^\s*-\s*\[ \]")
RULE_CITATION = re.compile(rf"ontologie\s*›\s*({ID})")
VERDICT = re.compile(r"^\s*Verdict\s*:\s*(Accepté|À reprendre)\s*$", re.IGNORECASE | re.MULTILINE)
REVISION = re.compile(r"^\s*Révision\s*:\s*`?([0-9a-fA-F]{7,40})`?\s*$", re.MULTILINE)
PASSAGE_HEADING = re.compile(r"^##\s+Passage\b", re.MULTILINE)
# Une exception : « exception: » juste après un marqueur de commentaire.
EXCEPTION = re.compile(r"(?:#|//|/\*|\*|--|;|<!--)\s*exception:(.*)$")
EXCEPTION_REVIEW = re.compile(r"^revoir:\s*(\S+)$")
EXCEPTION_MAX_DAYS = 90
TOOLBOX_COPY = "toolbox"  # doc/toolbox/ : copie des fiches de la boîte à outils, jamais analysée
EXTRACT_NAME = "spec-extract.md"
EXTRACT_HEADER = (
    "<!-- Généré par toolbox-checks à partir de doc/specs/ et doc/ontology/ — ne pas modifier.\n"
    "     Régénérer : python3 tools/toolbox-checks/toolbox_checks.py extract -->"
)
LETTERS = re.compile(r"[^\W\d_]+")
CAMEL_PART = re.compile(r"[A-ZÀ-Þ]?[a-zß-ÿ]+|[A-ZÀ-Þ]+(?![a-zß-ÿ])")


# --------------------------------------------------------------------------- config

@dataclass
class Config:
    root: Path
    doc: Path
    exclude_dirs: Set[str]
    exclude_globs: List[str]
    test_paths: List[Path]
    test_globs: List[str] = field(default_factory=list)
    commit_commands: List[str] = field(default_factory=list)
    mutation_paths: List[str] = field(default_factory=list)
    # Dossier de l'outil lui-même : jamais analysé (ses tests et sa doc contiennent des exemples).
    tool_dir: Path = field(default_factory=lambda: Path(__file__).resolve().parent)

    @property
    def ontology_dir(self) -> Path:
        return self.doc / "ontology"

    @property
    def specs_dir(self) -> Path:
        return self.doc / "specs"

    @property
    def archive_dir(self) -> Path:
        return self.doc / "changes" / "archive"

    @property
    def toolbox_copy_dir(self) -> Path:
        return self.doc / TOOLBOX_COPY

    @property
    def has_test_paths(self) -> bool:
        return bool(self.test_paths or self.test_globs)


def _is_glob(pattern: str) -> bool:
    return any(c in pattern for c in "*?[")


def load_config(root: Path) -> Config:
    root = Path(root).resolve()
    data = {}
    config_file = root / CONFIG_NAME
    if config_file.exists():
        data = json.loads(config_file.read_text(encoding="utf-8"))
    return Config(
        root=root,
        doc=root / data.get("doc_dir", "doc"),
        exclude_dirs=DEFAULT_EXCLUDE_DIRS | set(data.get("exclude_dirs", [])),
        exclude_globs=[CONFIG_NAME] + list(data.get("exclude_globs", [])),
        test_paths=[root / p for p in data.get("test_paths", []) if not _is_glob(p)],
        test_globs=[p for p in data.get("test_paths", []) if _is_glob(p)],
        commit_commands=list(data.get("commit_commands", [])),
        mutation_paths=list(data.get("mutation_paths", [])),
    )


# --------------------------------------------------------------------------- fichiers

def _is_under(path: Path, parent: Path) -> bool:
    try:
        path.resolve().relative_to(parent.resolve())
        return True
    except ValueError:
        return False


def _rel(cfg: Config, path: Path) -> str:
    try:
        return path.resolve().relative_to(cfg.root).as_posix()
    except ValueError:
        return path.as_posix()


def iter_text_files(cfg: Config, bases: List[Path]):
    """Fichiers texte sous `bases`, hors dossiers et motifs exclus."""
    for base in bases:
        if base.is_file():
            candidates = [base]
        elif base.is_dir():
            candidates = []
            for dirpath, dirnames, filenames in os.walk(base):
                dirnames[:] = sorted(
                    d for d in dirnames
                    if d not in cfg.exclude_dirs and not _is_under(Path(dirpath) / d, cfg.tool_dir)
                )
                candidates.extend(Path(dirpath) / f for f in sorted(filenames))
        else:
            continue
        for path in candidates:
            rel = _rel(cfg, path)
            if any(fnmatch.fnmatch(rel, g) for g in cfg.exclude_globs):
                continue
            try:
                if path.stat().st_size > MAX_FILE_SIZE:
                    continue
                raw = path.read_bytes()
            except OSError:
                continue
            if b"\0" in raw[:8192]:
                continue
            try:
                yield path, raw.decode("utf-8")
            except UnicodeDecodeError:
                continue


def _markdown_files(directory: Path) -> List[Path]:
    return sorted(directory.rglob("*.md")) if directory.is_dir() else []


def _lines_outside_fences(text: str):
    """(numéro, ligne) des lignes hors blocs de code Markdown."""
    in_fence = False
    for number, line in enumerate(text.split("\n"), start=1):
        if line.lstrip().startswith(("```", "~~~")):
            in_fence = not in_fence
            continue
        if not in_fence:
            yield number, line


def _section(text: str, title: str) -> List[str]:
    """Lignes d'une section `## title` (jusqu'au titre de même niveau ou supérieur)."""
    out, inside = [], False
    for _, line in _lines_outside_fences(text):
        if re.match(r"^#{1,2}\s", line):
            inside = line.strip().lstrip("#").strip() == title
            continue
        if inside:
            out.append(line)
    return out


def _table_rows(lines: List[str], keep_ticks: bool = False) -> List[List[str]]:
    """Lignes de données d'un tableau Markdown (sans en-tête ni séparateur)."""
    rows = [l.strip() for l in lines if l.strip().startswith("|")]
    data = []
    for row in rows[2:]:
        cells = [c.strip() if keep_ticks else c.strip().strip("`").strip() for c in row.strip("|").split("|")]
        data.append(cells)
    return data


# --------------------------------------------------------------------------- ontologie

def refused_words(cfg: Config) -> List[str]:
    words = []
    for path in _markdown_files(cfg.ontology_dir):
        for cells in _table_rows(_section(path.read_text(encoding="utf-8"), "Mots refusés")):
            if cells and cells[0]:
                words.append(cells[0])
    return words


def ontology_rules(cfg: Config) -> Dict[str, dict]:
    rules = {}
    for path in _markdown_files(cfg.ontology_dir):
        for cells in _table_rows(_section(path.read_text(encoding="utf-8"), "Règles"), keep_ticks=True):
            if cells:
                cells = [c.strip("`").strip() for c in cells[:3]] + cells[3:]
            if cells and ID_RE.match(cells[0]):
                testable = not (len(cells) > 2 and cells[2].lower().startswith("non"))
                text = cells[1] if len(cells) > 1 else ""
                applied = cells[3] if len(cells) > 3 else ""
                rules.setdefault(cells[0], {"file": path, "testable": testable, "count": 0, "text": text,
                                            "applied": applied})
                rules[cells[0]]["count"] += 1
    return rules


# --------------------------------------------------------------------------- vocabulaire

def _tokens(line: str) -> Set[str]:
    tokens = set()
    for word in LETTERS.findall(line):
        tokens.add(word.lower())
        tokens.update(part.lower() for part in CAMEL_PART.findall(word))
    return tokens


def _contains(word: str, line: str, tokens: Set[str]) -> bool:
    if " " in word.strip():
        return re.search(rf"(?<!\w){re.escape(word)}(?!\w)", line, re.IGNORECASE) is not None
    return word.lower() in tokens


def check_vocabulary(cfg: Config) -> List[str]:
    """Occurrences de mots refusés, hors archives, table des mots refusés et mentions « Autrefois »."""
    words = refused_words(cfg)
    if not words:
        return []
    hits = []
    for path, text in iter_text_files(cfg, [cfg.root]):
        if _is_under(path, cfg.archive_dir) or path.name == EXTRACT_NAME:
            continue
        if _is_under(path, cfg.toolbox_copy_dir):
            continue  # copie des fiches de la boîte à outils : leurs exemples citent des mots refusés
        if path.name == "proposal.md" and _is_under(path, cfg.doc / "changes"):
            continue  # une proposition explique un renommage : elle cite l'ancien mot
        in_ontology = _is_under(path, cfg.ontology_dir)
        in_refused_table = False
        for number, line in enumerate(text.split("\n"), start=1):
            if in_ontology:
                if re.match(r"^#{1,2}\s", line):
                    in_refused_table = line.strip().lstrip("#").strip() == "Mots refusés"
                if in_refused_table or "Autrefois" in line:
                    continue
            tokens = _tokens(line)
            for word in words:
                if _contains(word, line, tokens):
                    hits.append(f"{_rel(cfg, path)}:{number} : mot refusé « {word} »")
    return hits


# --------------------------------------------------------------------------- spécifications

@dataclass
class Specs:
    requirements: Dict[str, dict]
    criteria: Dict[str, dict]
    errors: List[str]


def parse_specs(cfg: Config) -> Specs:
    requirements, criteria, errors = {}, {}, []
    seen: Dict[str, str] = {}

    def register(identifier, where):
        if identifier in seen:
            errors.append(f"{where} : identifiant en double « {identifier} » (déjà en {seen[identifier]})")
        else:
            seen[identifier] = where

    for path in _markdown_files(cfg.specs_dir):
        current = None
        for number, line in _lines_outside_fences(path.read_text(encoding="utf-8")):
            where = f"{_rel(cfg, path)}:{number}"
            m = REQUIREMENT_HEADING.match(line)
            if m:
                current = m.group(1)
                register(current, where)
                requirements[current] = {"where": where, "file": path, "criteria": []}
                continue
            m = CRITERION_HEADING.match(line)
            if m:
                register(m.group(1), where)
                criteria[m.group(1)] = {"where": where, "file": path, "requirement": current}
                if current:
                    requirements[current]["criteria"].append(m.group(1))
                continue
            if re.match(r"^#{1,2}\s", line):
                current = None
    return Specs(requirements, criteria, errors)


def _test_files(cfg: Config):
    """Fichiers des chemins de test : chemins de test_paths, puis motifs (un `*` couvre aussi
    les sous-dossiers). Sans test_paths, aucun : une annotation hors des tests ne prouve rien."""
    seen: Set[Path] = set()
    for path, text in iter_text_files(cfg, cfg.test_paths):
        seen.add(path)
        yield path, text
    if cfg.test_globs:
        for path, text in iter_text_files(cfg, [cfg.root]):
            if path not in seen and any(fnmatch.fnmatch(_rel(cfg, path), g) for g in cfg.test_globs):
                yield path, text


def collect_annotations(cfg: Config) -> List[Tuple[str, str, str]]:
    """(type, identifiant, emplacement) pour chaque @spec / @rule des fichiers de test."""
    found = []
    for path, text in _test_files(cfg):
        if _is_under(path, cfg.doc):
            continue
        for number, line in enumerate(text.split("\n"), start=1):
            for kind, identifier in ANNOTATION.findall(line):
                found.append((kind, identifier, f"{_rel(cfg, path)}:{number}"))
    return found


def _tests_by_id(cfg: Config) -> Dict[str, List[str]]:
    by_id: Dict[str, List[str]] = {}
    for _, identifier, where in collect_annotations(cfg):
        by_id.setdefault(identifier, []).append(where)
    return by_id


def _mutation_glob(path: str, pattern: str) -> bool:
    """Motif à la manière des outils de mutation : `**/` couvre zéro ou plusieurs dossiers,
    `*` ne franchit pas un dossier."""
    regex, i = "", 0
    while i < len(pattern):
        if pattern.startswith("**/", i):
            regex, i = regex + "(?:.*/)?", i + 3
        elif pattern.startswith("**", i):
            regex, i = regex + ".*", i + 2
        elif pattern[i] == "*":
            regex, i = regex + "[^/]*", i + 1
        else:
            regex, i = regex + re.escape(pattern[i]), i + 1
    return re.fullmatch(regex, path) is not None


def check_mutation_scope(cfg: Config) -> List[str]:
    """Si `mutation_paths` est configuré : chaque règle critique (colonne « Appliquée où » remplie)
    y cite, entre accents graves, des chemins de code, et chacun est dans le périmètre muté.
    Une règle appliquée hors des fichiers mutés ne serait jamais éprouvée par la mutation."""
    if not cfg.mutation_paths:
        return []
    errors = []
    for identifier, rule in ontology_rules(cfg).items():
        applied = rule.get("applied", "").strip()
        if applied in ("", "—", "-", "–"):
            continue
        paths = [t for t in re.findall(r"`([^`\s]+)`", applied) if "/" in t or "." in t]
        where = _rel(cfg, rule["file"])
        if not paths:
            errors.append(f"{where} : règle « {identifier} » : « Appliquée où » sans chemin de code entre accents graves")
            continue
        for path in paths:
            covered = any(_mutation_glob(path, g) for g in cfg.mutation_paths) or (
                path.endswith("/") and any(g.startswith(path) for g in cfg.mutation_paths)
            )
            if not covered:
                errors.append(f"{where} : règle « {identifier} » appliquée dans « {path} », hors du périmètre de mutation")
    return errors


def check_traceability(cfg: Config, strict: bool = False) -> Tuple[List[str], List[str]]:
    """(erreurs, avertissements). En mode strict, l'absence de test est une erreur."""
    specs = parse_specs(cfg)
    rules = ontology_rules(cfg)
    errors = list(specs.errors)
    warnings: List[str] = []

    for identifier, rule in rules.items():
        if rule["count"] > 1:
            errors.append(f"{_rel(cfg, rule['file'])} : règle en double « {identifier} »")
        if identifier in specs.criteria or identifier in specs.requirements:
            errors.append(f"identifiant en double « {identifier} » (règle et spécification)")

    errors.extend(check_mutation_scope(cfg))

    if (specs.criteria or rules) and not cfg.has_test_paths:
        errors.append(
            f"{CONFIG_NAME} : « test_paths » absent ; sans lui aucune annotation n'est comptée comme test"
        )

    if (specs.criteria or rules) and cfg.has_test_paths and not any(True for _ in _test_files(cfg)):
        errors.append(
            f"{CONFIG_NAME} : « test_paths » ne désigne aucun fichier de test lisible ; "
            "un contrôle qui n'a rien lu ne prouve rien"
        )

    for identifier, requirement in specs.requirements.items():
        if not requirement["criteria"]:
            errors.append(f"{requirement['where']} : l'exigence « {identifier} » n'a aucun critère d'acceptation")

    for kind, identifier, where in collect_annotations(cfg):
        if kind == "spec" and identifier not in specs.criteria:
            if identifier in specs.requirements:
                errors.append(f"{where} : @spec cite l'exigence « {identifier} » ; citer un de ses critères")
            else:
                errors.append(f"{where} : @spec cite un critère inconnu « {identifier} »")
        if kind == "rule" and identifier not in rules:
            errors.append(f"{where} : @rule cite une règle inconnue « {identifier} »")

    tested = _tests_by_id(cfg)
    missing = [f"{c['where']} : critère sans test « {i} »" for i, c in specs.criteria.items() if i not in tested]
    missing += [
        f"{_rel(cfg, r['file'])} : règle testable sans test « {i} »"
        for i, r in rules.items()
        if r["testable"] and i not in tested
    ]
    (errors if strict else warnings).extend(missing)
    return errors, warnings


def _test_line(identifier: str, tested: Dict[str, List[str]]) -> str:
    files = sorted({place.rsplit(":", 1)[0] for place in tested.get(identifier, [])})
    return f"- Test : ✅ {', '.join(files)}" if files else "- Test : ❌ aucun"


def _rewrite_spec(text: str, tested: Dict[str, List[str]]) -> str:
    lines = text.split("\n")
    criteria_ids = [CRITERION_HEADING.match(l).group(1) for _, l in _lines_outside_fences(text) if CRITERION_HEADING.match(l)]
    covered = sum(1 for i in criteria_ids if i in tested)
    coverage = f"{len(criteria_ids)} critères, {covered} testés, {len(criteria_ids) - covered} sans test."

    out: List[str] = []
    state = {"criterion": None, "has_test": False, "in_coverage": False, "coverage_done": False}

    def close_block():
        if state["criterion"] and not state["has_test"]:
            i = len(out)
            while i > 0 and out[i - 1].strip() == "":
                i -= 1
            out.insert(i, _test_line(state["criterion"], tested))
        if state["in_coverage"] and not state["coverage_done"]:
            out.extend([coverage, ""])
        state.update(criterion=None, has_test=False, in_coverage=False, coverage_done=False)

    in_fence = False
    for line in lines:
        if line.lstrip().startswith(("```", "~~~")):
            in_fence = not in_fence
            out.append(line)
            continue
        if in_fence:
            out.append(line)
            continue
        if line.startswith("#"):
            close_block()
            m = CRITERION_HEADING.match(line)
            state["criterion"] = m.group(1) if m else None
            state["in_coverage"] = line.strip() == "## Couverture"
            out.append(line)
            continue
        if state["in_coverage"] and line.strip() and not state["coverage_done"]:
            out.append(coverage)
            state["coverage_done"] = True
            continue
        if state["criterion"] and TEST_LINE.match(line):
            if not state["has_test"]:
                out.append(_test_line(state["criterion"], tested))
                state["has_test"] = True
            continue
        out.append(line)
    close_block()
    return "\n".join(out)


def write_test_lines(cfg: Config) -> List[Path]:
    """Régénère les lignes « Test » et la section « Couverture » des spécifications."""
    tested = _tests_by_id(cfg)
    changed = []
    for path in _markdown_files(cfg.specs_dir):
        text = path.read_text(encoding="utf-8")
        new = _rewrite_spec(text, tested)
        if new != text:
            path.write_text(new, encoding="utf-8")
            changed.append(path)
    return changed


# --------------------------------------------------------------------------- extrait

def _requirement_blocks(cfg: Config) -> Dict[str, List[str]]:
    """Texte de chaque exigence (titre, énoncé, critères), tel qu'écrit dans la spécification."""
    blocks: Dict[str, List[str]] = {}
    for path in _markdown_files(cfg.specs_dir):
        current: Optional[str] = None
        in_fence = False
        for line in path.read_text(encoding="utf-8").split("\n"):
            if line.lstrip().startswith(("```", "~~~")):
                in_fence = not in_fence
            elif not in_fence:
                m = REQUIREMENT_HEADING.match(line)
                if m:
                    current = m.group(1)
                    blocks[current] = []
                elif re.match(r"^#{1,3}\s", line):
                    current = None
            if current:
                blocks[current].append(line)
    for lines in blocks.values():
        while lines and not lines[-1].strip():
            lines.pop()
    return blocks


def touched_ids(change: Path) -> Tuple[List[str], List[str]]:
    """Identifiants listés dans la rubrique « Exigences touchées » de la proposition."""
    proposal = change / "proposal.md"
    if not proposal.exists():
        return [], [f"{change.name} : proposal.md manquant"]
    text = proposal.read_text(encoding="utf-8")
    if not any(l.strip() == "## Exigences touchées" for _, l in _lines_outside_fences(text)):
        return [], [f"{change.name}/proposal.md : rubrique « ## Exigences touchées » manquante"]
    ids: List[str] = []
    for line in _section(text, "Exigences touchées"):
        if not line.lstrip().startswith(("-", "*")):
            continue  # seules les lignes de liste portent des identifiants
        for identifier in re.findall(rf"(?<![\w.-])({ID})(?![\w.-])", line):
            if identifier not in ids:
                ids.append(identifier)
    return ids, []


def build_extract(cfg: Config, change: Path) -> Tuple[str, List[str]]:
    """(texte de l'extrait, erreurs) pour un changement."""
    change = Path(change).resolve()
    ids, errors = touched_ids(change)
    if errors:
        return "", errors
    blocks = _requirement_blocks(cfg)
    criteria = parse_specs(cfg).criteria
    rules = ontology_rules(cfg)
    parts = [EXTRACT_HEADER, "", f"# Extrait de spécification — {change.name}", "", "## Exigences", ""]
    cited: List[str] = []
    for identifier in ids:
        if identifier in blocks:
            parts.extend(blocks[identifier] + [""])
            for line in blocks[identifier]:
                for rule in RULE_CITATION.findall(line):
                    if rule not in cited:
                        cited.append(rule)
        elif identifier in criteria:
            errors.append(f"{change.name}/proposal.md : « {identifier} » est un critère ; lister son exigence")
        else:
            errors.append(f"{change.name}/proposal.md : exigence inconnue « {identifier} »")
    if not ids:
        parts.extend(["Aucune exigence touchée.", ""])
    parts.extend(["## Règles de l'ontologie appliquées", ""])
    for rule in cited:
        if rule in rules:
            parts.append(f"- `{rule}` : {rules[rule]['text']}")
        else:
            errors.append(f"règle citée inconnue « {rule} »")
    if not cited:
        parts.append("Aucune.")
    return "\n".join(parts) + "\n", errors


def ongoing_changes(cfg: Config) -> List[Path]:
    changes = cfg.doc / "changes"
    if not changes.is_dir():
        return []
    return sorted(
        d for d in changes.iterdir()
        if d.is_dir() and d.name != "archive" and not d.name.startswith("_")
    )


def sync_extracts(cfg: Config) -> List[str]:
    """Régénère les extraits périmés. Renvoie les messages : fichiers écrits et erreurs."""
    messages = []
    for change in ongoing_changes(cfg):
        text, errors = build_extract(cfg, change)
        if errors:
            messages.extend(f"✗ {e}" for e in errors)
            continue
        target = change / EXTRACT_NAME
        if not target.exists() or target.read_text(encoding="utf-8") != text:
            target.write_text(text, encoding="utf-8")
            messages.append(f"régénéré : {_rel(cfg, target)}")
    return messages


# --------------------------------------------------------------------------- exceptions

def check_exceptions(cfg: Config, today: Optional[datetime.date] = None) -> Tuple[List[str], Dict[str, int]]:
    """(erreurs, nombre d'exceptions par règle). Format, sur la ligne de l'exception :
    `exception: <règle> — <motif> — revoir: AAAA-MM-JJ` (revoir omis si permanente).
    Cherche hors documentation et hors fichiers Markdown ; ne juge pas la pertinence du motif."""
    today = today or datetime.date.today()
    limit = today + datetime.timedelta(days=EXCEPTION_MAX_DAYS)
    errors: List[str] = []
    counts: Dict[str, int] = {}
    for path, text in iter_text_files(cfg, [cfg.root]):
        if _is_under(path, cfg.doc) or path.suffix.lower() == ".md":
            continue
        for number, line in enumerate(text.split("\n"), start=1):
            m = EXCEPTION.search(line)
            if not m:
                continue
            where = f"{_rel(cfg, path)}:{number}"
            body = re.sub(r"\s*(\*/|-->)\s*$", "", m.group(1)).strip()
            parts = [p.strip() for p in body.split("—")]
            rule = parts[0]
            if not rule:
                errors.append(f"{where} : exception sans règle")
                continue
            counts[rule] = counts.get(rule, 0) + 1
            if len(parts) < 2 or not parts[1]:
                errors.append(f"{where} : exception « {rule} » sans motif (exception: <règle> — <motif> — revoir: AAAA-MM-JJ)")
                continue
            if len(parts) > 3:
                errors.append(f"{where} : exception « {rule} » mal formée (trois parties au plus, séparées par « — »)")
                continue
            if len(parts) == 3:
                review = EXCEPTION_REVIEW.match(parts[2])
                try:
                    date = datetime.date.fromisoformat(review.group(1)) if review else None
                except ValueError:
                    date = None
                if date is None:
                    errors.append(f"{where} : exception « {rule} » : « revoir: AAAA-MM-JJ » attendu, trouvé « {parts[2]} »")
                elif date < today:
                    errors.append(f"{where} : exception « {rule} » : date de réexamen dépassée ({date.isoformat()})")
                elif date > limit:
                    errors.append(f"{where} : exception « {rule} » : réexamen à plus de {EXCEPTION_MAX_DAYS} jours ({date.isoformat()})")
    return errors, counts


def _report_exceptions(cfg: Config) -> bool:
    errors, counts = check_exceptions(cfg)
    for rule in sorted(counts):
        print(f"  {rule} : {counts[rule]}")
    return _report("Exceptions", errors)


# --------------------------------------------------------------------------- décisions

ARCHIVE_REF = re.compile(r"archive/([^\s/)\]`|]+)")
IN_FORCE = re.compile(r"^en vigueur$", re.IGNORECASE)
REPLACED = re.compile(r"^remplacée par\b", re.IGNORECASE)


def check_decisions(cfg: Config) -> Tuple[List[str], List[str]]:
    """Index des décisions de l'ontologie (Date | Décision | Changement | Statut) :
    chaque changement cité existe dans l'archive, une seule fois ; le statut est
    « En vigueur » ou « Remplacée par » un changement lui-même indexé.
    Un changement archivé absent de l'index : avertissement."""
    errors: List[str] = []
    rows = []
    for path in _markdown_files(cfg.ontology_dir):
        for cells in _table_rows(_section(path.read_text(encoding="utf-8"), "Index des décisions")):
            if any(cells):
                rows.append((path, cells))

    cited: Dict[str, Path] = {}
    for path, cells in rows:
        refs = ARCHIVE_REF.findall(cells[2]) if len(cells) > 2 else []
        if not refs:
            errors.append(f"{_rel(cfg, path)} : décision sans changement archivé cité « {' | '.join(cells)} »")
        for name in refs:
            if name in cited:
                errors.append(f"{_rel(cfg, path)} : changement cité deux fois dans l'index « {name} »")
            cited[name] = path
            if not (cfg.archive_dir / name).is_dir():
                errors.append(f"{_rel(cfg, path)} : changement archivé introuvable « archive/{name} »")

    for path, cells in rows:
        if len(cells) < 4:
            continue  # index sans colonne « Statut » : toléré
        status, own = cells[3], ARCHIVE_REF.findall(cells[2])
        if IN_FORCE.match(status):
            continue
        if not REPLACED.match(status):
            errors.append(f"{_rel(cfg, path)} : statut « {status} » : attendu « En vigueur » ou « Remplacée par archive/<dossier> »")
            continue
        replacements = ARCHIVE_REF.findall(status)
        if not replacements:
            errors.append(f"{_rel(cfg, path)} : « {status} » ne cite pas le changement qui remplace la décision")
        for name in replacements:
            if name in own:
                errors.append(f"{_rel(cfg, path)} : une décision ne se remplace pas elle-même « {name} »")
            elif name not in cited:
                errors.append(f"{_rel(cfg, path)} : décision remplaçante absente de l'index « archive/{name} »")

    warnings = []
    if cfg.archive_dir.is_dir():
        for folder in sorted(d for d in cfg.archive_dir.iterdir() if d.is_dir()):
            if folder.name not in cited:
                warnings.append(f"{_rel(cfg, folder)} : changement archivé absent de l'index des décisions")
    return errors, warnings


# --------------------------------------------------------------------------- livraison

def check_release(cfg: Config, change: Path) -> List[str]:
    """Contrôles avant archivage, limités aux exigences touchées par ce changement."""
    change = Path(change).resolve()
    errors, _ = check_traceability(cfg)
    ids, id_errors = touched_ids(change)
    errors += id_errors
    if not id_errors:
        errors += build_extract(cfg, change)[1]

    specs = parse_specs(cfg)
    blocks = _requirement_blocks(cfg)
    rules = ontology_rules(cfg)
    tested = _tests_by_id(cfg)
    touched = [i for i in ids if i in specs.requirements]
    criteria = [c for i in touched for c in specs.requirements[i]["criteria"]]
    cited = sorted({r for i in touched for l in blocks.get(i, []) for r in RULE_CITATION.findall(l)})

    for c in criteria:
        if c not in tested:
            errors.append(f"{specs.criteria[c]['where']} : critère sans test « {c} »")
    for r in cited:
        if r in rules and rules[r]["testable"] and r not in tested:
            errors.append(f"{_rel(cfg, rules[r]['file'])} : règle testable sans test « {r} »")

    tasks = change / "tasks.md"
    if not tasks.exists():
        errors.append(f"{_rel(cfg, change)} : tasks.md manquant")
    else:
        text = tasks.read_text(encoding="utf-8")
        for number, line in _lines_outside_fences(text):
            if UNCHECKED_TASK.match(line):
                errors.append(f"{_rel(cfg, tasks)}:{number} : tâche non cochée")
        bilan = _section(text, "Bilan")
        rows = [r for r in _table_rows(bilan) if r and r[0] and not r[0].startswith("<")]
        if not rows:
            errors.append(f"{_rel(cfg, tasks)} : bilan vide")
        bilan_text = "\n".join(bilan)
        for c in criteria:
            if not re.search(rf"(?<![\w.-]){re.escape(c)}(?![\w.-])", bilan_text):
                errors.append(f"{_rel(cfg, tasks)} : critère « {c} » absent du bilan")

    review = change / "review.md"
    if not review.exists():
        errors.append(f"{_rel(cfg, change)} : review.md manquant (verdict du juge)")
    else:
        verdicts = VERDICT.findall(review.read_text(encoding="utf-8"))
        if not verdicts or verdicts[-1].lower() != "accepté":
            errors.append(f"{_rel(cfg, review)} : dernier verdict du juge non « Accepté »")
        else:
            errors += check_judged_revision(cfg, review)

    test_plan = change / "test-plan.md"
    if test_plan.exists():
        for number, line in _lines_outside_fences(test_plan.read_text(encoding="utf-8")):
            if UNCHECKED_TASK.match(line):
                errors.append(f"{_rel(cfg, test_plan)}:{number} : vérification manuelle non cochée")

    for i in touched:
        for line in blocks.get(i, []):
            if CLARIFY.search(line):
                errors.append(f"{specs.requirements[i]['where']} : point « À clarifier » non tranché dans « {i} »")
    for path in _markdown_files(change):
        if path.name == EXTRACT_NAME:
            continue
        for number, line in _lines_outside_fences(path.read_text(encoding="utf-8")):
            if CLARIFY.search(line):
                errors.append(f"{_rel(cfg, path)}:{number} : point « À clarifier » non tranché")

    for path in sorted({specs.requirements[i]["file"] for i in touched}):
        for line in _section(path.read_text(encoding="utf-8"), "Hypothèses"):
            item = re.sub(r"^\s*[-*]\s*", "", line).strip()
            if line.strip().startswith(("-", "*")) and item:
                errors.append(f"{_rel(cfg, path)} : hypothèse non validée « {item} »")
    return errors


def _clean_git_env() -> Dict[str, str]:
    """Environnement sans les variables GIT_* que git pose dans un hook (index, dépôt, arbre de
    travail) : une commande lancée depuis le hook, des tests par exemple, agirait sinon sur
    le dépôt et l'index du commit en cours au lieu de ses propres dépôts temporaires."""
    return {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}


def _git(cfg: Config, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], cwd=cfg.root, capture_output=True, text=True)


def check_judged_revision(cfg: Config, review: Path) -> List[str]:
    """Le dernier passage du juge cite la révision jugée, et aucun fichier hors de la
    documentation (`doc/` et les fichiers Markdown de la racine, comme README.md) n'a changé depuis (commits ultérieurs, modifications non commitées,
    nouveaux fichiers) : un verdict vaut pour le code jugé, pas pour un autre."""
    text = review.read_text(encoding="utf-8")
    starts = [m.start() for m in PASSAGE_HEADING.finditer(text)]
    last = text[starts[-1]:] if starts else text
    found = REVISION.findall(last)
    where = _rel(cfg, review)
    if not found:
        return [f"{where} : le dernier passage ne cite pas la révision jugée (« Révision : <commit> »)"]
    revision = found[-1]
    if _git(cfg, "rev-parse", "--is-inside-work-tree").returncode != 0:
        return [f"{where} : pas de dépôt git, impossible de vérifier la révision jugée"]
    if _git(cfg, "rev-parse", "--verify", "--quiet", f"{revision}^{{commit}}").returncode != 0:
        return [f"{where} : révision jugée inconnue « {revision} »"]
    outside_doc = ["--", ".", f":(exclude){_rel(cfg, cfg.doc)}"]
    changed = _git(cfg, "diff", "--name-only", revision, *outside_doc).stdout.split()
    changed += _git(cfg, "ls-files", "--others", "--exclude-standard", *outside_doc).stdout.split()
    return [
        f"{path} : modifié depuis la révision jugée {revision[:12]} ; nouveau passage du juge requis"
        for path in sorted(set(changed))
        if not (("/" not in path) and path.lower().endswith(".md"))
    ]


def _is_test_path(cfg: Config, relative: str) -> bool:
    path = cfg.root / relative
    return any(_is_under(path, t) or path == t for t in cfg.test_paths) or any(
        fnmatch.fnmatch(relative, g) for g in cfg.test_globs
    )


def check_test_first(cfg: Config, change: Path) -> List[str]:
    """Avertissements : pour chaque critère ou règle citée du changement, le premier commit qui
    ajoute son annotation ne touche que des tests et de la documentation. Un commit qui mêle
    test et code ne prouve pas que le test a été vu échouer d'abord. Un historique réécrit
    (squash) ne permet pas ce contrôle : avertissement seulement, jamais bloquant."""
    ids, _ = touched_ids(Path(change).resolve())
    specs = parse_specs(cfg)
    rules = ontology_rules(cfg)
    blocks = _requirement_blocks(cfg)
    wanted = [(c, "spec") for i in ids if i in specs.requirements for c in specs.requirements[i]["criteria"]]
    wanted += [(r, "rule") for r in sorted({r for i in ids for l in blocks.get(i, []) for r in RULE_CITATION.findall(l)})
               if r in rules and rules[r]["testable"]]
    if _git(cfg, "rev-parse", "--is-inside-work-tree").returncode != 0:
        return []
    warnings: List[str] = []
    for identifier, kind in wanted:
        log = _git(cfg, "log", "--reverse", "--format=%H", f"-S@{kind} {identifier}").stdout.split()
        if not log:
            continue
        files = _git(cfg, "show", "--name-only", "--format=", log[0]).stdout.split("\n")
        files = [l for l in files if l.strip()]
        mixed = [
            p for p in files
            if not _is_test_path(cfg, p) and not _is_under(cfg.root / p, cfg.doc) and not (("/" not in p) and p.lower().endswith(".md"))
        ]
        if mixed:
            warnings.append(
                f"« {identifier} » : le test est apparu dans le même commit que du code ({mixed[0]}"
                f"{' et autres' if len(mixed) > 1 else ''}) ; rouge non prouvé, commiter le test d'abord"
            )
    return warnings


DECISION_DATE = re.compile(r"^\s*[-*]?\s*Validée le\s*:\s*\d{4}-\d{2}-\d{2}\s*$", re.MULTILINE)


def check_decision_release(cfg: Config, change: Path) -> List[str]:
    """Contrôles avant archivage d'une décision sans code : proposition seule, aucune
    exigence touchée, rubrique « Décision » remplie et datée par l'humain, rien à clarifier."""
    change = Path(change).resolve()
    ids, errors = touched_ids(change)
    if errors:
        return errors
    proposal = change / "proposal.md"
    if ids:
        errors.append(f"{_rel(cfg, proposal)} : une décision qui touche des exigences suit le flux complet ({', '.join(ids)})")
    text = proposal.read_text(encoding="utf-8")
    decision = [l.strip() for l in _section(text, "Décision") if l.strip()]
    if not [l for l in decision if not l.startswith("<") and not DECISION_DATE.match(l)]:
        errors.append(f"{_rel(cfg, proposal)} : rubrique « Décision » vide")
    if not DECISION_DATE.search("\n".join(decision)):
        errors.append(f"{_rel(cfg, proposal)} : ligne « Validée le : AAAA-MM-JJ » absente de la rubrique « Décision »")
    for path in _markdown_files(change):
        for number, line in _lines_outside_fences(path.read_text(encoding="utf-8")):
            if CLARIFY.search(line):
                errors.append(f"{_rel(cfg, path)}:{number} : point « À clarifier » non tranché")
    return errors


def archive_change(cfg: Config, change: Path, today: Optional[str] = None) -> Path:
    change = Path(change).resolve()
    today = today or datetime.date.today().isoformat()
    target = cfg.archive_dir / f"{today}-{change.name}"
    if target.exists():
        raise FileExistsError(f"{_rel(cfg, target)} existe déjà")
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(change), str(target))
    return target


# --------------------------------------------------------------------------- CLI

def _report(title: str, errors: List[str], warnings: List[str] = ()) -> bool:
    for w in warnings:
        print(f"  ! {w}")
    for e in errors:
        print(f"  ✗ {e}")
    status = "OK" if not errors else f"{len(errors)} erreur(s)"
    extra = f", {len(warnings)} avertissement(s)" if warnings else ""
    print(f"[{title}] {status}{extra}")
    return not errors


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Contrôles communs de la boîte à outils.")
    parser.add_argument("--root", default=".", help="racine du projet (défaut : dossier courant)")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("vocabulary", help="aucun mot refusé dans le dépôt")
    t = sub.add_parser("traceability", help="lien critères / règles / tests")
    t.add_argument("--strict", action="store_true", help="un critère ou une règle sans test bloque")
    t.add_argument("--write", action="store_true", help="régénère les lignes « Test » et la couverture")
    sub.add_parser("extract", help="génère l'extrait de spécification des changements en cours")
    sub.add_parser("decisions", help="index des décisions : changements cités existants et uniques")
    sub.add_parser("exceptions", help="exceptions aux contrôles : règle, motif, date de réexamen")
    c = sub.add_parser("commit", help="contrôles avant commit")
    c.add_argument("--stage", action="store_true",
                   help="ajoute à l'index les fichiers générés régénérés (hook pre-commit) au lieu de bloquer")
    r = sub.add_parser("release", help="contrôles avant archivage d'un changement")
    r.add_argument("change", help="dossier du changement (doc/changes/<nom>)")
    r.add_argument("--archive", action="store_true", help="archive le changement si tout passe")
    r.add_argument("--decision", action="store_true", help="décision sans code : proposition seule")
    args = parser.parse_args(argv)
    cfg = load_config(Path(args.root))

    if args.command == "vocabulary":
        return 0 if _report("Vocabulaire", check_vocabulary(cfg)) else 1

    if args.command == "traceability":
        if args.write:
            for path in write_test_lines(cfg):
                print(f"  mis à jour : {_rel(cfg, path)}")
        errors, warnings = check_traceability(cfg, strict=args.strict)
        return 0 if _report("Traçabilité", errors, warnings) else 1

    if args.command == "extract":
        messages = sync_extracts(cfg)
        for m in messages:
            print(f"  {m}")
        errors = [m for m in messages if m.startswith("✗")]
        print(f"[Extraits] {'OK' if not errors else f'{len(errors)} erreur(s)'}")
        return 0 if not errors else 1

    if args.command == "exceptions":
        return 0 if _report_exceptions(cfg) else 1

    if args.command == "decisions":
        errors, warnings = check_decisions(cfg)
        return 0 if _report("Décisions", errors, warnings) else 1

    if args.command == "commit":
        ok = _report("Vocabulaire", check_vocabulary(cfg))
        errors, warnings = check_traceability(cfg)
        ok = _report("Traçabilité", errors, warnings) and ok
        ok = _report_exceptions(cfg) and ok
        errors, warnings = check_decisions(cfg)
        ok = _report("Décisions", errors, warnings) and ok
        written = [f"régénéré : {_rel(cfg, p)}" for p in write_test_lines(cfg)]
        messages = written + sync_extracts(cfg)
        extract_errors = [m[2:] for m in messages if m.startswith("✗")]
        for m in messages:
            if m.startswith("✗"):
                continue
            target = m.split(" : ", 1)[1]
            if args.stage and _git(cfg, "add", "--", target).returncode == 0:
                print(f"  {m} — ajouté au commit")
            else:
                extract_errors.append(f"{m} — ajoutez-le au commit (git add) puis recommitez")
        ok = _report("Fichiers générés", extract_errors) and ok
        for command in cfg.commit_commands:
            print(f"[Projet] {command}")
            if subprocess.run(command, shell=True, cwd=cfg.root, env=_clean_git_env()).returncode != 0:
                print(f"  ✗ échec : {command}")
                ok = False
        return 0 if ok else 1

    if args.command == "release":
        change = Path(args.change)
        if not change.is_absolute():
            change = cfg.root / change
        if not change.is_dir():
            print(f"  ✗ dossier introuvable : {args.change}")
            return 1
        check = check_decision_release if args.decision else check_release
        extra = [] if args.decision else check_test_first(cfg, change)
        ok = _report("Livraison", check(cfg, change), extra)
        if ok and args.archive:
            print(f"  archivé : {_rel(cfg, archive_change(cfg, change))}")
        return 0 if ok else 1
    return 1


if __name__ == "__main__":
    sys.exit(main())
