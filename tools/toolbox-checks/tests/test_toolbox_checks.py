"""Tests des contrôles communs. Lancer : python3 -m unittest discover tools/toolbox-checks/tests"""
import datetime
import json
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import toolbox_checks as tc  # noqa: E402

ONTOLOGY = """\
# Ontologie — Démo

## Concepts

| Mot | Code | Définition |
|---|---|---|
| Bidule | `Bidule` | Une chose. Autrefois « zorglub ». Règles : `bidule.jamais-vide`. |

## Règles

| Identifiant | Règle | Testable |
|---|---|---|
| `bidule.jamais-vide` | Un bidule n'est jamais vide. | Oui |
| `bidule.esthetique` | Un bidule est joli. | Non (subjectif) |

## Mots refusés

| Mot refusé | Mot retenu |
|---|---|
| Zorglub | Bidule |
| truc machin | Bidule |
"""

SPEC = """\
# Spécification — Bidules

## Couverture
à générer

## Exigences

### bidules.creer
Quand l'utilisateur crée un Bidule, le système doit l'enregistrer.

#### Critères d'acceptation

##### bidules.creer.nominal
- Étant donné rien
- Quand l'utilisateur crée un Bidule
- Alors il existe
- Test : ancien contenu

##### bidules.creer.erreur
- Étant donné un nom vide
- Quand l'utilisateur crée un Bidule
- Alors le système refuse

## Hypothèses
-

## Hors périmètre
-
"""


PROPOSAL = """\
# Changement — demo

## Exigences touchées
- `bidules.creer`
"""


class Project:
    """Projet temporaire construit fichier par fichier."""

    def __init__(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name).resolve()

    def write(self, rel, content):
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(textwrap.dedent(content), encoding="utf-8")
        return path

    def config(self):
        return tc.load_config(self.root)

    def git(self, *args):
        return subprocess.run(
            ["git", "-c", "user.name=t", "-c", "user.email=t@example.invalid",
             "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", *args],
            cwd=self.root, capture_output=True, text=True, check=True,
        ).stdout.strip()

    def commit(self):
        """Commite tout l'état courant ; renvoie la révision."""
        if not (self.root / ".git").exists():
            self.git("init", "-q")
        self.git("add", "-A")
        self.git("commit", "-q", "--allow-empty", "-m", "état")
        return self.git("rev-parse", "HEAD")

    def judge(self, review="## Passage 1\nVerdict : Accepté\nRévision : {rev}\n"):
        """Commite le code, puis écrit la revue du juge sur cette révision."""
        rev = self.commit()
        return self.write("doc/changes/demo/review.md", review.format(rev=rev))

    def close(self):
        self._tmp.cleanup()


class Base(unittest.TestCase):
    def setUp(self):
        self.p = Project()
        self.p.write("doc/ontology/ontology.md", ONTOLOGY)
        self.p.write("doc/specs/bidules.md", SPEC)
        self.p.write("toolbox-checks.json", '{"test_paths": ["tests"]}')
        self.p.write("tests/base_test.py", "# fichier de test sans annotation\n")

    def tearDown(self):
        self.p.close()


class VocabularyTest(Base):
    def test_clean_project_passes(self):
        self.p.write("src/app.py", "def create_bidule():\n    pass\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_refused_word_in_code_is_found(self):
        self.p.write("src/app.py", "x = 1\nlabel = 'Zorglub'\n")
        hits = tc.check_vocabulary(self.p.config())
        self.assertEqual(len(hits), 1)
        self.assertIn("src/app.py:2", hits[0])

    def test_refused_word_inside_identifier_is_found(self):
        self.p.write("src/app.ts", "class ZorglubService {}\nconst zorglub_id = 1\n")
        self.assertEqual(len(tc.check_vocabulary(self.p.config())), 2)

    def test_refused_phrase_is_found(self):
        self.p.write("README.md", "Le Truc Machin est obsolète.\n")
        self.assertEqual(len(tc.check_vocabulary(self.p.config())), 1)

    def test_word_containing_refused_word_is_not_found(self):
        self.p.write("src/app.py", "zorglubesque = 1\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_ontology_refused_table_and_autrefois_are_exempt(self):
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_archive_is_exempt(self):
        self.p.write("doc/changes/archive/2026-01-01-x/proposal.md", "Zorglub devient Bidule.\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_ongoing_change_is_checked(self):
        self.p.write("doc/changes/x/tasks.md", "Zorglub reste.\n")
        self.assertEqual(len(tc.check_vocabulary(self.p.config())), 1)

    def test_excluded_dirs_are_skipped(self):
        self.p.write("node_modules/lib/index.js", "Zorglub\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])


class TraceabilityTest(Base):
    def test_unknown_spec_id_in_test_is_error(self):
        self.p.write("tests/test_a.py", "# @spec bidules.inconnu.cas\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("bidules.inconnu.cas" in e for e in errors))

    def test_requirement_id_cited_instead_of_criterion_is_error(self):
        self.p.write("tests/test_a.py", "# @spec bidules.creer\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("exigence" in e for e in errors))

    def test_unknown_rule_id_is_error(self):
        self.p.write("tests/test_a.py", "# @rule bidule.inexistante\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("bidule.inexistante" in e for e in errors))

    def test_requirement_without_criterion_is_error(self):
        self.p.write("doc/specs/autre.md", "# Spécification — Autre\n\n### autre.seule\nLe système doit exister.\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("autre.seule" in e for e in errors))

    def test_duplicate_id_is_error(self):
        self.p.write("doc/specs/autre.md", "### bidules.creer\nX\n\n##### bidules.creer.autre\n- a\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("en double" in e for e in errors))

    def test_untested_items_are_warnings_by_default(self):
        errors, warnings = tc.check_traceability(self.p.config())
        self.assertEqual(errors, [])
        self.assertEqual(len(warnings), 3)  # 2 critères + 1 règle testable

    def test_untested_items_are_errors_when_strict(self):
        errors, _ = tc.check_traceability(self.p.config(), strict=True)
        self.assertEqual(len(errors), 3)

    def test_non_testable_rule_is_not_required(self):
        self.p.write(
            "tests/test_a.py",
            "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n",
        )
        errors, warnings = tc.check_traceability(self.p.config(), strict=True)
        self.assertEqual((errors, warnings), ([], []))

    def test_rules_table_with_application_column_is_read(self):
        self.p.write(
            "doc/ontology/ontology.md",
            ONTOLOGY.replace(
                "| Identifiant | Règle | Testable |\n|---|---|---|",
                "| Identifiant | Règle | Testable | Appliquée où |\n|---|---|---|---|",
            )
            .replace("| Oui |", "| Oui | Interface, API → `creer_bidule` |")
            .replace("| Non (subjectif) |", "| Non (subjectif) | — |"),
        )
        self.p.write(
            "tests/test_a.py",
            "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n",
        )
        errors, warnings = tc.check_traceability(self.p.config(), strict=True)
        self.assertEqual((errors, warnings), ([], []))

    def test_spec_examples_in_code_fences_are_ignored(self):
        self.p.write("doc/specs/guide.md", "```\n### faux.exemple\n```\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertEqual(errors, [])


class WriteTest(Base):
    def test_write_generates_test_lines_and_coverage(self):
        self.p.write("tests/test_a.py", "x = 1\n# @spec bidules.creer.nominal\n")
        tc.write_test_lines(self.p.config())
        text = (self.p.root / "doc/specs/bidules.md").read_text(encoding="utf-8")
        self.assertIn("- Test : ✅ tests/test_a.py", text)
        self.assertNotIn("tests/test_a.py:", text)
        self.assertIn("- Test : ❌ aucun", text)
        self.assertNotIn("ancien contenu", text)
        self.assertIn("2 critères, 1 testés, 1 sans test.", text)
        self.assertNotIn("à générer", text)

    def test_write_is_idempotent(self):
        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n")
        tc.write_test_lines(self.p.config())
        first = (self.p.root / "doc/specs/bidules.md").read_text(encoding="utf-8")
        tc.write_test_lines(self.p.config())
        second = (self.p.root / "doc/specs/bidules.md").read_text(encoding="utf-8")
        self.assertEqual(first, second)
        self.assertEqual(second.count("- Test :"), 2)


class ReleaseTest(Base):
    def _change(self, tasks):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", tasks)
        self.p.write(
            "tests/test_a.py",
            "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n",
        )
        self.p.judge()
        return self.p.root / "doc/changes/demo"

    DONE = (
        "# Tâches — demo\n\n## Tâches\n- [x] Fait\n\n## Bilan\n\n"
        "| Exigence / critère / règle | État | Prouvé par |\n|---|---|---|\n"
        "| bidules.creer.nominal | ✅ fait | tests/test_a.py |\n"
        "| bidules.creer.erreur | ✅ fait | tests/test_a.py |\n"
    )

    def test_complete_change_passes(self):
        change = self._change(self.DONE)
        self.assertEqual(tc.check_release(self.p.config(), change), [])

    def test_unchecked_task_blocks(self):
        change = self._change(self.DONE.replace("- [x] Fait", "- [ ] Pas fait"))
        self.assertTrue(any("non cochée" in e for e in tc.check_release(self.p.config(), change)))

    def test_empty_bilan_blocks(self):
        change = self._change("# Tâches\n\n## Tâches\n- [x] Fait\n\n## Bilan\n\n| A | B | C |\n|---|---|---|\n| | | |\n")
        self.assertTrue(any("bilan" in e.lower() for e in tc.check_release(self.p.config(), change)))

    def test_clarification_marker_blocks(self):
        change = self._change(self.DONE)
        spec = self.p.root / "doc/specs/bidules.md"
        spec.write_text(spec.read_text(encoding="utf-8").replace("le système doit l'enregistrer.", "le système doit l'enregistrer.\n⚠ À clarifier : quelle couleur ?"), encoding="utf-8")
        self.assertTrue(any("clarifier" in e for e in tc.check_release(self.p.config(), change)))

    def test_hypothesis_blocks(self):
        change = self._change(self.DONE)
        spec = self.p.root / "doc/specs/bidules.md"
        spec.write_text(spec.read_text(encoding="utf-8").replace("## Hypothèses\n-", "## Hypothèses\n- Les bidules sont bleus."), encoding="utf-8")
        self.assertTrue(any("ypothèse" in e for e in tc.check_release(self.p.config(), change)))

    def test_untested_criterion_blocks(self):
        change = self._change(self.DONE)
        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n")
        self.assertTrue(tc.check_release(self.p.config(), change))

    def test_missing_proposal_blocks(self):
        change = self._change(self.DONE)
        (change / "proposal.md").unlink()
        self.assertTrue(any("proposal.md" in e for e in tc.check_release(self.p.config(), change)))

    def test_archive_moves_change_with_date(self):
        change = self._change(self.DONE)
        target = tc.archive_change(self.p.config(), change, today="2026-11-23")
        self.assertFalse(change.exists())
        self.assertEqual(target.name, "2026-11-23-demo")
        self.assertTrue((target / "tasks.md").exists())


SPEC_WITH_RULE = SPEC.replace(
    "### bidules.creer\n",
    "### bidules.creer\nRègle appliquée : ontologie › bidule.jamais-vide\n\n",
)


class ExtractTest(Base):
    def setUp(self):
        super().setUp()
        self.p.write("doc/specs/bidules.md", SPEC_WITH_RULE)
        self.p.write("doc/specs/autre.md", "### autre.chose\nLe système doit X.\n\n##### autre.chose.cas\n- a\n")
        self.change = self.p.root / "doc/changes/demo"
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)

    def test_extract_contains_touched_requirement_with_criteria_and_rules(self):
        text, errors = tc.build_extract(self.p.config(), self.change)
        self.assertEqual(errors, [])
        self.assertIn("ne pas modifier", text)
        self.assertIn("### bidules.creer", text)
        self.assertIn("##### bidules.creer.nominal", text)
        self.assertIn("##### bidules.creer.erreur", text)
        self.assertIn("`bidule.jamais-vide` : Un bidule n'est jamais vide.", text)
        self.assertNotIn("autre.chose", text)
        self.assertNotIn("Hypothèses", text)

    def test_unknown_id_is_error(self):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL + "- `bidules.inconnue`\n")
        _, errors = tc.build_extract(self.p.config(), self.change)
        self.assertTrue(any("bidules.inconnue" in e for e in errors))

    def test_criterion_id_is_error_with_hint(self):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL + "- `bidules.creer.nominal`\n")
        _, errors = tc.build_extract(self.p.config(), self.change)
        self.assertTrue(any("exigence" in e for e in errors))

    def test_only_list_items_are_read(self):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL + "\n(Sert à générer `spec-extract.md`.)\n")
        _, errors = tc.build_extract(self.p.config(), self.change)
        self.assertEqual(errors, [])

    def test_missing_section_is_error(self):
        self.p.write("doc/changes/demo/proposal.md", "# Changement — demo\n")
        _, errors = tc.build_extract(self.p.config(), self.change)
        self.assertTrue(any("Exigences touchées" in e for e in errors))

    def test_sync_writes_then_is_stable(self):
        cfg = self.p.config()
        self.assertEqual(len(tc.sync_extracts(cfg)), 1)  # créé
        self.assertTrue((self.change / "spec-extract.md").exists())
        self.assertEqual(tc.sync_extracts(cfg), [])  # à jour

    def test_spec_change_makes_extract_stale(self):
        cfg = self.p.config()
        tc.sync_extracts(cfg)
        spec = self.p.root / "doc/specs/bidules.md"
        spec.write_text(spec.read_text(encoding="utf-8").replace("l'enregistrer", "le conserver"), encoding="utf-8")
        self.assertEqual(len(tc.sync_extracts(cfg)), 1)
        self.assertIn("le conserver", (self.change / "spec-extract.md").read_text(encoding="utf-8"))

    def test_archived_changes_are_not_synced(self):
        self.p.write("doc/changes/archive/2026-01-01-vieux/proposal.md", PROPOSAL)
        tc.sync_extracts(self.p.config())
        self.assertFalse((self.p.root / "doc/changes/archive/2026-01-01-vieux/spec-extract.md").exists())

    def test_extract_is_exempt_from_vocabulary(self):
        self.p.write("doc/changes/demo/spec-extract.md", "Zorglub\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_commit_regenerates_stale_extract_and_fails(self):
        import contextlib
        import io

        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = tc.main(["--root", str(self.p.root), "commit"])
        self.assertEqual(code, 1)
        self.assertIn("git add", out.getvalue())
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(tc.main(["--root", str(self.p.root), "extract"]), 0)


class ReviewVerdictTest(Base):
    def _change(self, review):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE)
        self.p.write(
            "tests/test_a.py",
            "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n",
        )
        if review is None:
            self.p.commit()
        else:
            self.p.judge(review)
        return self.p.root / "doc/changes/demo"

    def test_missing_review_blocks(self):
        errors = tc.check_release(self.p.config(), self._change(None))
        self.assertTrue(any("review.md" in e for e in errors))

    def test_last_verdict_must_be_accepted(self):
        review = "## Passage 1\nVerdict : Accepté\nRévision : {rev}\n\n## Passage 2\nVerdict : À reprendre\nRévision : {rev}\n"
        errors = tc.check_release(self.p.config(), self._change(review))
        self.assertTrue(any("verdict" in e.lower() for e in errors))

    def test_accepted_last_verdict_passes(self):
        review = "## Passage 1\nVerdict : À reprendre\nRévision : {rev}\n\n## Passage 2\nVerdict : Accepté\nRévision : {rev}\n"
        self.assertEqual(tc.check_release(self.p.config(), self._change(review)), [])

    def test_revision_missing_from_last_passage_blocks(self):
        review = "## Passage 1\nVerdict : À reprendre\nRévision : {rev}\n\n## Passage 2\nVerdict : Accepté\n"
        errors = tc.check_release(self.p.config(), self._change(review))
        self.assertTrue(any("révision jugée" in e for e in errors), errors)

    def test_unknown_revision_blocks(self):
        review = "## Passage 1\nVerdict : Accepté\nRévision : 0123456789abcdef0123456789abcdef01234567\n"
        errors = tc.check_release(self.p.config(), self._change(review))
        self.assertTrue(any("inconnue" in e for e in errors), errors)

    def test_code_committed_after_judgement_blocks(self):
        change = self._change("## Passage 1\nVerdict : Accepté\nRévision : {rev}\n")
        self.p.write("src/app.py", "x = 2\n")
        self.p.commit()
        errors = tc.check_release(self.p.config(), change)
        self.assertTrue(any("src/app.py" in e and "juge" in e for e in errors), errors)

    def test_uncommitted_code_change_blocks(self):
        change = self._change("## Passage 1\nVerdict : Accepté\nRévision : {rev}\n")
        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\nx = 1\n")
        errors = tc.check_release(self.p.config(), change)
        self.assertTrue(any("tests/test_a.py" in e and "juge" in e for e in errors), errors)

    def test_new_untracked_file_blocks(self):
        change = self._change("## Passage 1\nVerdict : Accepté\nRévision : {rev}\n")
        self.p.write("src/nouveau.py", "x = 1\n")
        errors = tc.check_release(self.p.config(), change)
        self.assertTrue(any("src/nouveau.py" in e for e in errors), errors)

    def test_documentation_change_after_judgement_passes(self):
        change = self._change("## Passage 1\nVerdict : Accepté\nRévision : {rev}\n")
        self.p.write("doc/changes/demo/notes.md", "Relecture faite.\n")
        self.p.commit()
        self.assertEqual(tc.check_release(self.p.config(), change), [])

    def test_no_git_repository_blocks(self):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE)
        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n")
        self.p.write("doc/changes/demo/review.md", "Verdict : Accepté\nRévision : abcdef1\n")
        errors = tc.check_release(self.p.config(), self.p.root / "doc/changes/demo")
        self.assertTrue(any("git" in e for e in errors), errors)


class ScopedReleaseTest(Base):
    def setUp(self):
        super().setUp()
        self.change = self.p.root / "doc/changes/demo"
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE)
        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n")
        self.p.judge("Verdict : Accepté\nRévision : {rev}\n")

    def errors(self):
        return tc.check_release(self.p.config(), self.change)

    def test_other_changes_do_not_block(self):
        self.p.write("doc/specs/autre.md", "### autre.x\nX\n⚠ À clarifier : ?\n\n##### autre.x.cas\n- a\n\n## Hypothèses\n- Bleu.\n")
        self.assertEqual(self.errors(), [])

    def test_untested_rule_not_cited_does_not_block(self):
        self.assertEqual(self.errors(), [])  # bidule.jamais-vide n'est pas citée par l'exigence

    def test_cited_rule_without_test_blocks(self):
        self.p.write("doc/specs/bidules.md", SPEC_WITH_RULE)
        self.assertTrue(any("bidule.jamais-vide" in e for e in self.errors()))

    def test_criterion_missing_from_bilan_blocks(self):
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE.replace("| bidules.creer.erreur | ✅ fait | tests/test_a.py |\n", ""))
        self.assertTrue(any("bidules.creer.erreur" in e and "bilan" in e for e in self.errors()))

    def test_unchecked_manual_check_blocks(self):
        self.p.write("doc/changes/demo/test-plan.md", "## Vérifications manuelles\n- [ ] Ouvrir l'écran\n")
        self.assertTrue(any("test-plan.md" in e for e in self.errors()))

    def test_template_verdict_line_is_not_accepted(self):
        self.p.write("doc/changes/demo/review.md", "Verdict : Accepté | À reprendre\nRévision : abcdef1\n")
        self.assertTrue(any("verdict" in e.lower() for e in self.errors()))


class CommitSyncTest(Base):
    def test_commit_regenerates_test_lines_and_fails(self):
        import contextlib
        import io

        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n")
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = tc.main(["--root", str(self.p.root), "commit"])
        self.assertEqual(code, 1)
        self.assertIn("bidules.md", out.getvalue())
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(tc.main(["--root", str(self.p.root), "commit"]), 0)

    def test_templates_folder_is_not_a_change(self):
        self.p.write("doc/changes/_templates/proposal.md", "# Changement — <nom>\n")
        self.assertEqual(tc.sync_extracts(self.p.config()), [])

    def test_proposal_may_cite_refused_word(self):
        self.p.write("doc/changes/demo/proposal.md", "Zorglub devient Bidule.\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])


class SelfExclusionTest(Base):
    def test_tool_directory_is_never_scanned(self):
        tool = self.p.root / "tools" / "toolbox-checks"
        self.p.write("tools/toolbox-checks/README.md", "Zorglub\n# @spec bidules.inconnu.cas\n")
        cfg = self.p.config()
        cfg.tool_dir = tool
        self.assertEqual(tc.check_vocabulary(cfg), [])
        errors, _ = tc.check_traceability(cfg)
        self.assertEqual(errors, [])


class EdgeCaseTest(Base):
    def test_binary_and_excluded_glob_files_are_skipped(self):
        (self.p.root / "img.bin").write_bytes(b"Zorglub\0\0")
        self.p.write("toolbox-checks.json", '{"test_paths": ["tests"], "exclude_globs": ["generated/*"]}')
        self.p.write("generated/x.py", "Zorglub\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_non_utf8_file_is_skipped(self):
        (self.p.root / "latin.txt").write_bytes("Zorglub é".encode("latin-1"))
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_no_refused_words_means_no_hit(self):
        self.p.write("doc/ontology/ontology.md", "# Ontologie\n")
        self.p.write("src/a.py", "Zorglub\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])

    def test_test_paths_limit_annotation_scan(self):
        self.p.write("toolbox-checks.json", '{"test_paths": ["tests", "missing", "one_test.py"]}')
        self.p.write("src/a.py", "# @spec bidules.inconnu.cas\n")
        self.p.write("one_test.py", "# @spec bidules.creer.nominal\n")
        errors, warnings = tc.check_traceability(self.p.config())
        self.assertEqual(errors, [])
        self.assertEqual(len(warnings), 2)

    def test_duplicate_rule_and_rule_spec_collision_are_errors(self):
        self.p.write(
            "doc/ontology/autre.md",
            "## Règles\n\n| Identifiant | Règle | Testable |\n|---|---|---|\n"
            "| `bidule.jamais-vide` | doublon | Oui |\n| `bidules.creer` | collision | Oui |\n",
        )
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("règle en double" in e for e in errors))
        self.assertTrue(any("règle et spécification" in e for e in errors))

    def test_criterion_outside_requirement_is_tolerated(self):
        self.p.write("doc/specs/libre.md", "## Divers\n\n##### libre.seul.cas\n- a\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertEqual(errors, [])

    def test_empty_coverage_section_is_filled(self):
        self.p.write("doc/specs/vide.md", "# S\n\n## Couverture\n\n## Exigences\n\n### vide.x\nX\n\n##### vide.x.cas\n- a\n```\n##### faux.cas\n```\n")
        tc.write_test_lines(self.p.config())
        text = (self.p.root / "doc/specs/vide.md").read_text(encoding="utf-8")
        self.assertIn("1 critères, 0 testés, 1 sans test.", text)
        self.assertEqual(text.count("- Test :"), 1)

    def test_archive_refuses_existing_target(self):
        change = self.p.root / "doc/changes/demo"
        change.mkdir(parents=True)
        (self.p.root / "doc/changes/archive/2026-11-23-demo").mkdir(parents=True)
        with self.assertRaises(FileExistsError):
            tc.archive_change(self.p.config(), change, today="2026-11-23")

    def test_missing_tasks_blocks_release(self):
        change = self.p.root / "doc/changes/demo"
        change.mkdir(parents=True)
        (change / "proposal.md").write_text("# P\n", encoding="utf-8")
        self.assertTrue(any("tasks.md manquant" in e for e in tc.check_release(self.p.config(), change)))


class DecisionsTest(Base):
    INDEX = """\

        ## Index des décisions

        | Date | Décision | Changement |
        |---|---|---|
        {rows}
        """

    def write_index(self, *rows):
        index = textwrap.dedent(self.INDEX).format(rows="\n".join(rows))
        self.p.write("doc/ontology/ontology.md", ONTOLOGY + index)

    def archive(self, name):
        self.p.write(f"doc/changes/archive/{name}/proposal.md", "# Changement\n")

    def test_cited_archived_change_passes(self):
        self.archive("2026-10-12-kanban-vers-crm")
        self.write_index("| 2026-10-12 | Le Kanban devient le CRM | `archive/2026-10-12-kanban-vers-crm` |")
        self.assertEqual(tc.check_decisions(self.p.config()), ([], []))

    def test_missing_archived_change_is_error(self):
        self.write_index("| 2026-10-12 | Le Kanban devient le CRM | `archive/2026-10-12-kanban-vers-crm` |")
        errors, _ = tc.check_decisions(self.p.config())
        self.assertEqual(len(errors), 1)
        self.assertIn("introuvable", errors[0])

    def test_change_cited_twice_is_error(self):
        self.archive("2026-10-12-kanban-vers-crm")
        self.write_index(
            "| 2026-10-12 | Le Kanban devient le CRM | `archive/2026-10-12-kanban-vers-crm` |",
            "| 2026-10-13 | Autre décision | [lien](../changes/archive/2026-10-12-kanban-vers-crm/proposal.md) |",
        )
        errors, _ = tc.check_decisions(self.p.config())
        self.assertEqual(len(errors), 1)
        self.assertIn("deux fois", errors[0])

    def test_decision_without_change_is_error(self):
        self.write_index("| 2026-10-12 | Décision sans trace | — |")
        errors, _ = tc.check_decisions(self.p.config())
        self.assertIn("sans changement archivé", errors[0])

    def test_archived_change_missing_from_index_is_warning(self):
        self.archive("2026-10-12-kanban-vers-crm")
        self.write_index("|  |  |  |")
        errors, warnings = tc.check_decisions(self.p.config())
        self.assertEqual(errors, [])
        self.assertEqual(len(warnings), 1)

    STATUS_INDEX = """\

        ## Index des décisions

        | Date | Décision | Changement | Statut |
        |---|---|---|---|
        {rows}
        """

    def write_status_index(self, *rows):
        index = textwrap.dedent(self.STATUS_INDEX).format(rows="\n".join(rows))
        self.p.write("doc/ontology/ontology.md", ONTOLOGY + index)

    def test_replaced_decision_citing_indexed_change_passes(self):
        self.archive("2026-10-12-kanban")
        self.archive("2026-11-02-crm")
        self.write_status_index(
            "| 2026-10-12 | Kanban | `archive/2026-10-12-kanban` | Remplacée par `archive/2026-11-02-crm` |",
            "| 2026-11-02 | CRM | `archive/2026-11-02-crm` | En vigueur |",
        )
        self.assertEqual(tc.check_decisions(self.p.config()), ([], []))

    def test_replacement_not_indexed_is_error(self):
        self.archive("2026-10-12-kanban")
        self.archive("2026-11-02-crm")
        self.write_status_index(
            "| 2026-10-12 | Kanban | `archive/2026-10-12-kanban` | Remplacée par `archive/2026-11-02-crm` |",
        )
        errors, _ = tc.check_decisions(self.p.config())
        self.assertEqual(len(errors), 1)
        self.assertIn("remplaçante absente", errors[0])

    def test_replaced_without_reference_is_error(self):
        self.archive("2026-10-12-kanban")
        self.write_status_index("| 2026-10-12 | Kanban | `archive/2026-10-12-kanban` | Remplacée par la suivante |")
        errors, _ = tc.check_decisions(self.p.config())
        self.assertIn("ne cite pas", errors[0])

    def test_decision_replacing_itself_is_error(self):
        self.archive("2026-10-12-kanban")
        self.write_status_index(
            "| 2026-10-12 | Kanban | `archive/2026-10-12-kanban` | Remplacée par `archive/2026-10-12-kanban` |"
        )
        errors, _ = tc.check_decisions(self.p.config())
        self.assertIn("elle-même", errors[0])

    def test_unknown_status_is_error(self):
        self.archive("2026-10-12-kanban")
        self.write_status_index("| 2026-10-12 | Kanban | `archive/2026-10-12-kanban` | Peut-être |")
        errors, _ = tc.check_decisions(self.p.config())
        self.assertIn("statut", errors[0])

    def test_commit_fails_on_broken_index(self):
        self.write_index("| 2026-10-12 | Le Kanban devient le CRM | `archive/2026-10-12-absent` |")
        import contextlib
        import io

        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(tc.main(["--root", str(self.p.root), "decisions"]), 1)
            self.assertEqual(tc.main(["--root", str(self.p.root), "commit"]), 1)


class DecisionReleaseTest(Base):
    PROPOSAL = """\
        # Changement — outil-de-mutation

        ## Demande
        Choisir l'outil de mutation.

        ## Exigences touchées

        ## Décision
        On garde l'outil actuel, mutation ciblée sur les fichiers modifiés.
        - Conséquences : la nuit rattrape le reste.
        Validée le : 2026-12-04
        """

    def change(self, proposal=None):
        self.p.write("doc/changes/outil-de-mutation/proposal.md", proposal or self.PROPOSAL)
        return self.p.root / "doc/changes/outil-de-mutation"

    def test_complete_decision_passes_without_tasks_or_review(self):
        self.assertEqual(tc.check_decision_release(self.p.config(), self.change()), [])

    def test_missing_validation_date_blocks(self):
        change = self.change(self.PROPOSAL.replace("Validée le : 2026-12-04\n", ""))
        self.assertTrue(any("Validée le" in e for e in tc.check_decision_release(self.p.config(), change)))

    def test_empty_decision_blocks(self):
        proposal = self.PROPOSAL.replace(
            "On garde l'outil actuel, mutation ciblée sur les fichiers modifiés.\n        - Conséquences : la nuit rattrape le reste.\n", ""
        )
        errors = tc.check_decision_release(self.p.config(), self.change(proposal))
        self.assertTrue(any("vide" in e for e in errors))

    def test_touched_requirement_blocks(self):
        change = self.change(self.PROPOSAL.replace("## Exigences touchées\n", "## Exigences touchées\n        - `bidules.creer`\n"))
        self.assertTrue(any("flux complet" in e for e in tc.check_decision_release(self.p.config(), change)))

    def test_clarification_blocks(self):
        change = self.change(self.PROPOSAL + "\nÀ clarifier : quel outil ?\n")
        self.assertTrue(any("clarifier" in e for e in tc.check_decision_release(self.p.config(), change)))

    def test_cli_archives_decision(self):
        import contextlib
        import io

        self.change()
        with contextlib.redirect_stdout(io.StringIO()):
            code = tc.main(["--root", str(self.p.root), "release", "doc/changes/outil-de-mutation", "--decision", "--archive"])
        self.assertEqual(code, 0)
        archived = list((self.p.root / "doc/changes/archive").iterdir())
        self.assertEqual(len(archived), 1)
        self.assertTrue(archived[0].name.endswith("-outil-de-mutation"))


class CliTest(Base):
    def run_cli(self, *args):
        import contextlib
        import io

        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = tc.main(["--root", str(self.p.root), *args])
        return code, out.getvalue()

    def _complete_tests(self):
        self.p.write(
            "tests/test_a.py",
            "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n",
        )

    def test_vocabulary_command(self):
        self.assertEqual(self.run_cli("vocabulary")[0], 0)
        self.p.write("src/a.py", "Zorglub\n")
        code, out = self.run_cli("vocabulary")
        self.assertEqual(code, 1)
        self.assertIn("✗", out)

    def test_traceability_command_writes_and_reports(self):
        code, out = self.run_cli("traceability", "--write")
        self.assertEqual(code, 0)
        self.assertIn("mis à jour", out)
        self.assertIn("avertissement", out)
        self.assertEqual(self.run_cli("traceability", "--strict")[0], 1)

    def test_commit_command_runs_project_commands(self):
        self._complete_tests()
        self.run_cli("traceability", "--write")
        self.p.write("toolbox-checks.json", '{"test_paths": ["tests"], "commit_commands": ["true"]}')
        self.assertEqual(self.run_cli("commit")[0], 0)
        self.p.write("toolbox-checks.json", '{"test_paths": ["tests"], "commit_commands": ["false"]}')
        code, out = self.run_cli("commit")
        self.assertEqual(code, 1)
        self.assertIn("échec", out)

    def test_commit_commands_do_not_inherit_git_variables(self):
        self._complete_tests()
        self.run_cli("traceability", "--write")
        probe = 'test -z "$GIT_INDEX_FILE" && test -z "$GIT_DIR"'
        self.p.write("toolbox-checks.json",
                     json.dumps({"test_paths": ["tests"], "commit_commands": [probe]}))
        old = {k: os.environ.get(k) for k in ("GIT_INDEX_FILE", "GIT_DIR")}
        os.environ["GIT_INDEX_FILE"] = "/tmp/x"
        os.environ["GIT_DIR"] = "/tmp/y"
        try:
            self.assertEqual(self.run_cli("commit")[0], 0)
        finally:
            for k, v in old.items():
                os.environ.pop(k, None)
                if v is not None:
                    os.environ[k] = v

    def test_commit_stage_adds_regenerated_files(self):
        self._complete_tests()
        self.p.commit()
        code, out = self.run_cli("commit", "--stage")
        self.assertEqual(code, 0, out)
        self.assertIn("ajouté au commit", out)
        staged = self.p.git("diff", "--cached", "--name-only")
        self.assertIn("doc/specs/bidules.md", staged)

    def test_commit_without_stage_blocks_on_regenerated_files(self):
        self._complete_tests()
        self.p.commit()
        self.assertEqual(self.run_cli("commit")[0], 1)

    def test_release_command_archives(self):
        self._complete_tests()
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE)
        self.p.judge()
        code, out = self.run_cli("release", "doc/changes/demo", "--archive")
        self.assertEqual(code, 0, out)
        self.assertIn("archivé", out)
        self.assertFalse((self.p.root / "doc/changes/demo").exists())

    def test_release_command_on_missing_dir(self):
        code, out = self.run_cli("release", "doc/changes/absent")
        self.assertEqual(code, 1)
        self.assertIn("introuvable", out)


class TestPathsTest(Base):
    def test_annotation_outside_test_paths_is_not_a_test(self):
        self.p.write("src/app.py", "# @spec bidules.creer.nominal\n")
        _, warnings = tc.check_traceability(self.p.config())
        self.assertTrue(any("bidules.creer.nominal" in w for w in warnings), warnings)

    def test_missing_test_paths_is_error_when_something_to_trace(self):
        self.p.write("toolbox-checks.json", "{}")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("test_paths" in e for e in errors), errors)

    def test_test_paths_matching_no_file_is_error(self):
        self.p.write("toolbox-checks.json", '{"test_paths": ["nulle-part", "absent/*.test.ts"]}')
        errors, _ = tc.check_traceability(self.p.config())
        self.assertTrue(any("aucun fichier de test" in e for e in errors), errors)

    def test_test_paths_with_a_file_is_not_that_error(self):
        self.p.write("tests/one_test.py", "# rien\n")
        errors, _ = tc.check_traceability(self.p.config())
        self.assertFalse(any("aucun fichier de test" in e for e in errors), errors)

    def test_mutation_glob_double_star_covers_nested_and_direct_files(self):
        g = "src/infra/**/*.ts"
        self.assertTrue(tc._mutation_glob("src/infra/a.ts", g))
        self.assertTrue(tc._mutation_glob("src/infra/deep/a.ts", g))
        self.assertFalse(tc._mutation_glob("src/other/a.ts", g))
        self.assertTrue(tc._mutation_glob("src/domain/a.ts", "src/domain/*.ts"))
        self.assertFalse(tc._mutation_glob("src/domain/deep/a.ts", "src/domain/*.ts"))

    def test_mutation_scope_is_off_without_config(self):
        self.assertEqual(tc.check_mutation_scope(self.p.config()), [])

    def test_mutation_scope_flags_rule_outside_perimeter(self):
        self.p.write("toolbox-checks.json", json.dumps({"test_paths": ["tests"], "mutation_paths": ["src/domain/*.ts"]}))
        self.p.write("doc/ontology/extra.md", "## Règles\n\n| Identifiant | Règle | Testable | Appliquée où |\n|---|---|---|---|\n"
                     "| zone.dans | R | Oui | `src/domain/a.ts` |\n"
                     "| zone.hors | R | Oui | `src/infra/store.ts` et `src/domain/b.ts` |\n"
                     "| zone.sans | R | Oui | le stockage |\n"
                     "| zone.libre | R | Oui | — |\n")
        errors = tc.check_mutation_scope(self.p.config())
        self.assertEqual(len(errors), 2, errors)
        self.assertTrue(any("zone.hors" in e and "src/infra/store.ts" in e for e in errors))
        self.assertTrue(any("zone.sans" in e for e in errors))

    def test_missing_test_paths_is_fine_on_an_empty_project(self):
        p = Project()
        try:
            errors, _ = tc.check_traceability(p.config())
            self.assertEqual(errors, [])
        finally:
            p.close()

    def test_release_refuses_criterion_cited_only_in_production_code(self):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE)
        self.p.write("src/app.py", "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n")
        self.p.judge()
        errors = tc.check_release(self.p.config(), self.p.root / "doc/changes/demo")
        self.assertTrue(any("critère sans test" in e for e in errors), errors)

    def test_root_markdown_change_after_judge_is_allowed(self):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE)
        self._complete = self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n")
        self.p.judge()
        self.p.write("README.md", "# Projet\n")
        errors = tc.check_judged_revision(self.p.config(), self.p.root / "doc/changes/demo/review.md")
        self.assertEqual(errors, [])
        self.p.write("src/app.py", "x = 1\n")
        errors = tc.check_judged_revision(self.p.config(), self.p.root / "doc/changes/demo/review.md")
        self.assertTrue(any("src/app.py" in e for e in errors), errors)

    def _release_fixture(self):
        self.p.write("doc/changes/demo/proposal.md", PROPOSAL)
        self.p.write("doc/changes/demo/tasks.md", ReleaseTest.DONE)

    def test_test_first_commit_gives_no_warning(self):
        self._release_fixture()
        self.p.commit()
        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n")
        self.p.commit()
        self.p.write("src/app.py", "x = 1\n")
        self.p.commit()
        self.assertEqual(tc.check_test_first(self.p.config(), self.p.root / "doc/changes/demo"), [])

    def test_test_and_code_in_one_commit_warns(self):
        self._release_fixture()
        self.p.write("src/app.py", "x = 1\n")
        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n# @spec bidules.creer.erreur\n# @rule bidule.jamais-vide\n")
        self.p.commit()
        warnings = tc.check_test_first(self.p.config(), self.p.root / "doc/changes/demo")
        self.assertTrue(any("bidules.creer.nominal" in w and "src/app.py" in w for w in warnings), warnings)

    def test_glob_test_path_covers_colocated_tests(self):
        self.p.write("toolbox-checks.json", '{"test_paths": ["src/*.test.ts"]}')
        self.p.write("src/deep/app.test.ts", "// @spec bidules.creer.nominal\n")
        self.p.write("src/deep/app.ts", "// @spec bidules.creer.erreur\n")
        tested = tc._tests_by_id(self.p.config())
        self.assertIn("bidules.creer.nominal", tested)
        self.assertNotIn("bidules.creer.erreur", tested)


class HookChainTest(unittest.TestCase):
    """Le hook de la boîte à outils garde actifs les hooks propres au projet."""

    def setUp(self):
        self.p = Project()
        self.p.git("init", "-q")
        hooks = self.p.root / "tools/toolbox-checks"
        hooks.mkdir(parents=True)
        for name in ("pre-commit", "pre-push", "toolbox_checks.py"):
            shutil.copy(Path(tc.__file__).parent / name, hooks / name)
        self.p.write("toolbox-checks.json", "{}")

    def tearDown(self):
        self.p.close()

    def _local(self, name, body):
        path = self.p.root / ".git/hooks" / name
        path.write_text("#!/bin/sh\n" + body)
        path.chmod(0o755)

    def _run(self, name, *args):
        env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        return subprocess.run([str(self.p.root / "tools/toolbox-checks" / name), *args],
                              cwd=self.p.root, capture_output=True, text=True, env=env)

    def test_failing_local_pre_commit_blocks_the_commit(self):
        self._local("pre-commit", "echo garde-locale >&2\nexit 1\n")
        result = self._run("pre-commit")
        self.assertEqual(result.returncode, 1)
        self.assertIn("garde-locale", result.stderr)

    def test_without_local_hook_common_checks_run(self):
        result = self._run("pre-commit")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("Vocabulaire", result.stdout)

    def test_local_pre_push_is_kept_and_receives_its_arguments(self):
        self._local("pre-push", 'echo "$1" > "$(dirname "$0")/vu"\nexit 3\n')
        self.assertEqual(self._run("pre-push", "origin").returncode, 3)
        self.assertEqual((self.p.root / ".git/hooks/vu").read_text().strip(), "origin")

    def test_pre_push_without_local_hook_passes(self):
        self.assertEqual(self._run("pre-push", "origin").returncode, 0)


class ExceptionsTest(Base):
    TODAY = datetime.date(2026, 12, 4)

    def errors(self):
        return tc.check_exceptions(self.p.config(), today=self.TODAY)[0]

    def test_complete_exception_passes_and_is_counted(self):
        self.p.write("src/a.py", "x = 1  # noqa: E501  # exception: E501 — URL de 140 caractères — revoir: 2027-01-15\n")
        self.p.write("src/b.ts", "// eslint-disable-next-line no-console -- exception: no-console — sortie de l'outil en ligne de commande\n")
        errors, counts = tc.check_exceptions(self.p.config(), today=self.TODAY)
        self.assertEqual(errors, [])
        self.assertEqual(counts, {"E501": 1, "no-console": 1})

    def test_missing_reason_blocks(self):
        self.p.write("src/a.py", "x = 1  # noqa  # exception: E501\n")
        self.assertTrue(any("sans motif" in e for e in self.errors()))

    def test_empty_reason_blocks(self):
        self.p.write("src/a.py", "x = 1  # exception: E501 —  — revoir: 2027-01-15\n")
        self.assertTrue(any("sans motif" in e for e in self.errors()))

    def test_missing_rule_blocks(self):
        self.p.write("src/a.py", "x = 1  # exception: — un motif\n")
        self.assertTrue(any("sans règle" in e for e in self.errors()))

    def test_past_review_date_blocks(self):
        self.p.write("src/a.py", "# exception: E501 — motif — revoir: 2026-12-03\n")
        self.assertTrue(any("dépassée" in e for e in self.errors()))

    def test_review_date_beyond_90_days_blocks(self):
        self.p.write("src/a.py", "# exception: E501 — motif — revoir: 2027-03-05\n")
        self.assertTrue(any("90 jours" in e for e in self.errors()))

    def test_review_date_at_90_days_passes(self):
        self.p.write("src/a.py", "# exception: E501 — motif — revoir: 2027-03-04\n")
        self.assertEqual(self.errors(), [])

    def test_malformed_review_blocks(self):
        self.p.write("src/a.py", "# exception: E501 — motif — revoir: bientôt\n")
        self.assertTrue(any("AAAA-MM-JJ" in e for e in self.errors()))

    def test_block_comment_closer_is_ignored(self):
        self.p.write("src/a.css", "/* exception: color-no-hex — couleur imposée par la charte du client */\n")
        self.assertEqual(self.errors(), [])

    def test_code_and_mentions_are_not_exceptions(self):
        self.p.write("src/a.py", "try:\n    pass\nexcept ValueError as exception:\n    pass\n# on journalise l'exception: puis on relance\n")
        self.p.write("doc/regles.md", "# exception: sans motif dans la documentation\n")
        self.p.write("NOTES.md", "* exception: sans motif dans un fichier Markdown\n")
        self.assertEqual(self.errors(), [])

    def test_commit_fails_on_exception_without_reason(self):
        import contextlib
        import io

        self.p.write("tests/test_a.py", "# @spec bidules.creer.nominal\n")
        with contextlib.redirect_stdout(io.StringIO()):
            tc.main(["--root", str(self.p.root), "commit"])  # régénère les lignes « Test »
        self.p.write("src/a.py", "x = 1  # exception: E501\n")
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            self.assertEqual(tc.main(["--root", str(self.p.root), "commit"]), 1)
        self.assertIn("[Exceptions] 1 erreur(s)", out.getvalue())


class ToolboxCopyTest(Base):
    def test_toolbox_copy_is_exempt_from_vocabulary(self):
        self.p.write("doc/toolbox/developer/fiche.md", "Exemple : Zorglub devient Bidule.\n")
        self.assertEqual(tc.check_vocabulary(self.p.config()), [])


class ConfigTest(unittest.TestCase):
    def test_config_file_overrides_defaults(self):
        p = Project()
        try:
            p.write("toolbox-checks.json", '{"doc_dir": "docs", "exclude_dirs": ["generated"], "test_paths": ["spec"]}')
            cfg = p.config()
            self.assertEqual(cfg.doc, p.root / "docs")
            self.assertIn("generated", cfg.exclude_dirs)
            self.assertEqual(cfg.test_paths, [p.root / "spec"])
        finally:
            p.close()


if __name__ == "__main__":
    unittest.main()
