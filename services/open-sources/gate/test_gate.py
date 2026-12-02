import json
import tempfile
import unittest
from pathlib import Path

from gate import (mentions_open_license, classify_web_page, detect_linked_licenses, Policy, Registry, decide_fetch, decide_store, detect_page_dates,
                  detect_page_licenses, license_score, normalize_license, normalize_url)

POLICY_JSON = {"min_license_score": 5, "require_page_license": False, "catalogs": {}}


def make(tmp, **over):
    p = Path(tmp) / "policy.json"
    p.write_text(json.dumps({**POLICY_JSON, **over}))
    return Policy(p), Registry(Path(tmp) / "registry.json")


class Licenses(unittest.TestCase):
    def test_normalize(self):
        cases = {
            "https://creativecommons.org/licenses/by/4.0/": "cc-by",
            "http://creativecommons.org/licenses/by-sa/3.0/deed.en": "cc-by-sa",
            "https://creativecommons.org/licenses/by-nc-nd/4.0/": "cc-by-nc-nd",
            "https://creativecommons.org/publicdomain/zero/1.0/": "cc0",
            "https://creativecommons.org/publicdomain/mark/1.0/": "public-domain",
            "CC BY 4.0": "cc-by", "CC-BY-SA-4.0": "cc-by-sa", "cc0-1.0": "cc0",
            "CC BY-NC 4.0 International": "cc-by-nc", "Public Domain": "public-domain",
            "cc-by": "cc-by", "cc0": "cc0", "CC0": "cc0", "": None, None: None,
        }
        for raw, want in cases.items():
            self.assertEqual(normalize_license(raw), want, raw)

    def test_unknown_never_accepted(self):
        with tempfile.TemporaryDirectory() as tmp:
            policy, _ = make(tmp)
            for raw in ["All rights reserved", "elsevier-specific: oa user license", "mit", None]:
                self.assertFalse(policy.accepts(raw), raw)

    def test_detect(self):
        html = """<html><head>
        <link rel="license" href="https://creativecommons.org/licenses/by/4.0/">
        <meta name="dc.rights" content="https://creativecommons.org/licenses/by-nc/4.0/">
        <script type="application/ld+json">{"@type":"Article","license":
          {"@id":"https://creativecommons.org/licenses/by-sa/4.0/"}}</script>
        </head><body><a href="https://creativecommons.org/licenses/by-nd/4.0/">not declared</a>
        </body></html>"""
        self.assertEqual(detect_page_licenses(html), ["cc-by", "cc-by-nc", "cc-by-sa"])
        self.assertEqual(detect_page_licenses("<p>nothing"), [])
        self.assertEqual(detect_page_licenses(""), [])


class Gates(unittest.TestCase):
    def test_fetch_gate(self):
        with tempfile.TemporaryDirectory() as tmp:
            policy, reg = make(tmp)
            reg.admit("https://Example.org/paper/1/", "cc-by", "openalex", "T")
            reg.admit("https://example.org/nc", "cc-by-nc", "openalex", "T")
            self.assertTrue(decide_fetch("https://example.org/paper/1#sec", policy, reg)[0])
            self.assertFalse(decide_fetch("https://example.org/other", policy, reg)[0])
            self.assertFalse(decide_fetch("https://example.org/nc", policy, reg)[0])
            self.assertFalse(decide_fetch("http://example.org/paper/1", policy, reg)[0])
            self.assertFalse(decide_fetch("file:///etc/passwd", policy, reg)[0])
            # registry survives a restart
            self.assertTrue(decide_fetch("https://example.org/paper/1", policy,
                                         Registry(Path(tmp) / "registry.json"))[0])

    def test_store_gate(self):
        with tempfile.TemporaryDirectory() as tmp:
            policy, _ = make(tmp)
            self.assertTrue(decide_store([], "cc-by", policy)[0])
            self.assertTrue(decide_store(["cc-by"], "cc-by", policy)[0])
            self.assertFalse(decide_store(["cc-by", "cc-by-nc-nd"], "cc-by", policy)[0])
            strict, _ = make(tmp, require_page_license=True)
            self.assertFalse(decide_store([], "cc-by", strict)[0])
            self.assertTrue(decide_store(["cc0"], "cc-by", strict)[0])

    def test_license_score_and_threshold(self):
        self.assertEqual([license_score(x) for x in
                          ["cc0", "CC BY 4.0", "cc-by-nc-sa", "cc-by-nd", "cc-by-nc-nd", "mit", None]],
                         [5, 5, 4, 3, 3, 1, 1])
        with tempfile.TemporaryDirectory() as tmp:
            p5, _ = make(tmp)
            self.assertFalse(p5.accepts("cc-by-nc"))
            p4, _ = make(tmp, min_license_score=4)
            self.assertTrue(p4.accepts("cc-by-nc-sa"))
            self.assertFalse(p4.accepts("cc-by-nd"))
            p1, _ = make(tmp, min_license_score=1)   # never admits unlicensed material
            self.assertFalse(p1.accepts(None))
            self.assertFalse(p1.accepts("all rights reserved"))

    def test_dates(self):
        html = """<meta property="article:published_time" content="2025-03-01">
        <script type="application/ld+json">{"dateModified":"2026-10-02T00:00:00Z"}</script>"""
        self.assertEqual(detect_page_dates(html),
                         {"published": "2025-03-01", "modified": "2026-10-02T00:00:00Z"})
        self.assertEqual(detect_page_dates("<p>x"), {})

    def test_registry_keeps_fetch_state(self):
        with tempfile.TemporaryDirectory() as tmp:
            _, reg = make(tmp)
            reg.admit("https://a.org/x", "cc-by", "openalex", "T")
            reg.update("https://a.org/x", fetched=True)
            reg.admit("https://a.org/x", "cc-by", "openalex", "T2")
            self.assertTrue(reg.lookup("https://a.org/x")["fetched"])

    def test_whole_site_catalogs(self):
        cats = {"wikiversity": {"enabled": True, "host": "en.wikiversity.org", "license": "cc-by-sa",
                                "whole_site": True, "path_prefix": "/wiki/"},
                "mit_ocw": {"enabled": True, "host": "ocw.mit.edu", "license": "cc-by-nc-sa",
                            "whole_site": True, "path_prefix": "/courses/"},
                "off": {"enabled": False, "host": "off.example.org", "license": "cc-by", "whole_site": True}}
        with tempfile.TemporaryDirectory() as tmp:
            p4, reg = make(tmp, min_license_score=4, catalogs=cats)
            ok, _, rec = decide_fetch("https://en.wikiversity.org/wiki/Artificial_intelligence", p4, reg)
            self.assertTrue(ok); self.assertEqual(rec["catalog"], "wikiversity")
            self.assertTrue(decide_fetch("https://ocw.mit.edu/courses/6-034/pages/syllabus/", p4, reg)[0])
            for bad in ["https://ocw.mit.edu/about/",                      # outside the path prefix
                        "https://en.wikiversity.org/w/index.php?title=X",  # outside /wiki/
                        "https://en.wikiversity.org.evil.com/wiki/X",      # look-alike host
                        "https://evil.com/wiki/en.wikiversity.org",
                        "http://en.wikiversity.org/wiki/X",                # not https
                        "https://off.example.org/x"]:                      # disabled catalog
                self.assertFalse(decide_fetch(bad, p4, reg)[0], bad)
        with tempfile.TemporaryDirectory() as tmp:
            p5, reg = make(tmp, min_license_score=5, catalogs=cats)        # NC not accepted at 5
            self.assertFalse(decide_fetch("https://ocw.mit.edu/courses/6-034/", p5, reg)[0])
            self.assertTrue(decide_fetch("https://en.wikiversity.org/wiki/X", p5, reg)[0])

    def test_open_web_tracks(self):
        with tempfile.TemporaryDirectory() as tmp:
            off, reg = make(tmp, min_license_score=4)
            reg.admit_web("https://blog.example.com/post", "Post")
            self.assertFalse(decide_fetch("https://blog.example.com/post", off, reg)[0])   # switched off
            on, _ = make(tmp, min_license_score=4, open_web={"enabled": True})
            self.assertTrue(decide_fetch("https://blog.example.com/post", on, reg)[0])
            self.assertFalse(decide_fetch("https://blog.example.com/other", on, reg)[0])   # not a search result
            self.assertFalse(decide_fetch("http://blog.example.com/post", on, reg)[0])
            # a catalog record is never downgraded to an open-web record
            reg.admit("https://a.org/x", "cc-by", "openalex", "T")
            reg.admit_web("https://a.org/x", "T")
            self.assertEqual(reg.lookup("https://a.org/x")["catalog"], "openalex")

            c = lambda declared, linked=(): classify_web_page(list(declared), list(linked), on)
            self.assertEqual((c(["cc-by-sa"])["track"], c(["cc-by-sa"])["license_score"]), ("reusable", 5))
            self.assertEqual(c(["cc-by-nc-sa"])["track"], "reusable")
            self.assertEqual(c(["cc-by-nd"])["track"], "link_only")              # below threshold
            mixed = c(["cc-by", "cc-by-nc-nd"])                                  # strictest wins
            self.assertEqual((mixed["track"], mixed["license"]), ("link_only", "cc-by-nc-nd"))
            self.assertEqual(c([])["track"], "link_only")
            self.assertEqual(c(["all-rights-reserved"])["track"], "link_only")   # unknown text is not a license
            linked = c([], ["cc-by-sa"])                                         # a bare link never grants reuse
            self.assertEqual((linked["track"], linked["needs_human_check"]), ("link_only", True))

    def test_text_mention_flags_for_review(self):
        html = "<script>var x='Creative Commons'</script><p>All content is Creative Commons Attribution-ShareAlike v4.0</p>"
        self.assertTrue(mentions_open_license(html))
        self.assertFalse(mentions_open_license("<script>var x='Creative Commons'</script><p>All rights reserved</p>"))
        with tempfile.TemporaryDirectory() as tmp:
            on, _ = make(tmp, min_license_score=4, open_web={"enabled": True})
            v = classify_web_page([], [], on, mentioned=True)
            self.assertEqual((v["track"], v["needs_human_check"]), ("link_only", True))

    def test_linked_vs_declared(self):
        html = """<a rel="license" href="https://creativecommons.org/licenses/by/4.0/">x</a>
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode">Attribution 4.0</a>
        <a href="https://example.com/creativecommons">no</a>"""
        self.assertEqual(detect_page_licenses(html), ["cc-by"])
        self.assertEqual(detect_linked_licenses(html), ["cc-by-nc-sa"])

    def test_url(self):
        self.assertEqual(normalize_url("HTTPS://A.org/x/?q=1#f"), "https://a.org/x?q=1")

    def test_html_to_text_for_direct_backend(self):
        import core
        html = """<html><head><title>Prompt Injection Lesson</title>
        <style>body{color:red}</style><script>alert(1)</script></head>
        <body><nav>Menu</nav><main><h1>Overview</h1><p>Direct vs indirect attacks.</p></main>
        <footer>Copyright</footer></body></html>"""
        title, text = core.html_to_text(html)
        self.assertEqual(title, "Prompt Injection Lesson")
        self.assertIn("Overview", text)
        self.assertIn("Direct vs indirect attacks.", text)
        self.assertNotIn("alert(1)", text)
        self.assertNotIn("Menu", text)

    def test_supabase_export_guardrail(self):
        import sys
        hpc_dir = str(Path(__file__).resolve().parent.parent / "hpc")
        if hpc_dir not in sys.path:
            sys.path.insert(0, hpc_dir)
        import export_supabase
        reusable = {
            "url": "https://en.wikiversity.org/wiki/Test",
            "title": "Test Lesson",
            "catalog": "wikiversity",
            "track": "reusable",
            "allowed_uses": {"link": True, "store_copy": True, "adapt": True},
            "description": "A short open lesson.",
            "license": "cc-by-sa",
            "total": 22,
            "scores": {"accuracy": 4, "pedagogical_framing": 5, "currency": 5, "authority": 3, "license": 5},
            "credit": {"authors": []},
        }
        r_row = export_supabase.build_material_row(
            reusable, "prompt injection", "first-year undergraduates",
            "open-sources/abc123/test.md", file_size=1234, mime_type="text/markdown",
        )
        # Verify exact column names from ALIGN supabase/migrations/20261108023735_remote_schema.sql
        expected_cols = {
            "title", "description", "topic", "resource_type", "discipline",
            "intended_audience", "difficulty", "author", "source_name", "source_url",
            "license", "tags", "storage_path", "mime_type", "file_size",
            "version", "status", "metadata",
        }
        self.assertEqual(set(r_row.keys()), expected_cols)
        self.assertEqual(r_row["storage_path"], "open-sources/abc123/test.md")
        self.assertEqual(r_row["mime_type"], "text/markdown")
        self.assertEqual(r_row["file_size"], 1234)
        self.assertEqual(r_row["difficulty"], "introductory")
        self.assertEqual(r_row["source_name"], "Wikiversity")
        self.assertEqual(r_row["source_url"], reusable["url"])
        self.assertEqual(r_row["status"], "under_review")
        self.assertEqual(r_row["resource_type"], "lesson")
        self.assertEqual(r_row["metadata"]["rubric"]["total"], 22)

        link_only = {**reusable, "track": "link_only",
                     "allowed_uses": {"link": True, "store_copy": False, "adapt": False}, "license": None}
        lo_row = export_supabase.build_material_row(
            link_only, "prompt injection", "first-year undergraduates",
            "should-be-stripped.md", file_size=999, mime_type="text/markdown",
        )
        self.assertIsNone(lo_row["storage_path"])
        self.assertIsNone(lo_row["mime_type"])
        self.assertIsNone(lo_row["file_size"])

        # Legacy JWT keys send Authorization + apikey; new sb_publishable_/sb_secret_ keys send apikey only.
        jwt_hdrs = export_supabase._supabase_headers("aaa.bbb.ccc")
        self.assertEqual(jwt_hdrs["apikey"], "aaa.bbb.ccc")
        self.assertEqual(jwt_hdrs["Authorization"], "Bearer aaa.bbb.ccc")
        sb_hdrs = export_supabase._supabase_headers("sb_publishable_1234567890")
        self.assertEqual(sb_hdrs["apikey"], "sb_publishable_1234567890")
        self.assertNotIn("Authorization", sb_hdrs)

    def test_filter_candidates_diversity_and_backfill(self):
        import sys
        hpc_dir = str(Path(__file__).resolve().parent.parent / "hpc")
        if hpc_dir not in sys.path:
            sys.path.insert(0, hpc_dir)
        import curate_batch
        results = [
            {"url": f"https://en.wikiversity.org/wiki/P{i}", "title": f"WV {i}", "catalog": "wikiversity",
             "license": "cc-by-sa", "license_score": 5} for i in range(5)
        ] + [
            {"url": "https://en.wikiversity.org/wiki/P0", "title": "Dup", "catalog": "wikiversity",
             "license": "cc-by-sa", "license_score": 5},
            {"url": "https://en.wikipedia.org/wiki/A", "title": "WP A", "catalog": "wikipedia",
             "license": "cc-by-sa", "license_score": 5},
            {"url": "https://arxiv.org/abs/1234", "title": "Paper", "catalog": "openalex",
             "license": "cc-by", "license_score": 5},
        ]
        out = curate_batch.filter_candidates(results, max_items=5, max_per_catalog=2)
        self.assertEqual(len(out["skipped"]), 1)
        self.assertEqual(len(out["to_fetch"]), 5)
        cats = [x["catalog"] for x in out["to_fetch"]]
        # Round 1 picks 2 wikiversity + 1 wikipedia + 1 openalex; Round 2 backfills 1 more wikiversity.
        self.assertEqual(cats[:4], ["wikiversity", "wikiversity", "wikipedia", "openalex"])
        self.assertEqual(cats[4], "wikiversity")

    def test_content_total_removes_license_skew(self):
        import core
        with tempfile.TemporaryDirectory() as tmp:
            orig_evals = core.EVALS
            try:
                core.EVALS = Path(tmp) / "evaluations.jsonl"
                rows = [
                    # Weak CC-licensed page: 11/20 content + 5 license = 16/25
                    {"url": "https://en.wikipedia.org/wiki/Weak", "title": "Weak CC", "track": "reusable",
                     "scores": {"accuracy": 3, "pedagogical_framing": 2, "currency": 3, "authority": 3, "license": 5},
                     "total": 16, "lowest": "pedagogical_framing", "license": "cc-by-sa"},
                    # Medium CC-licensed page: 14/20 content + 5 license = 19/25
                    {"url": "https://en.wikipedia.org/wiki/Med", "title": "Med CC", "track": "reusable",
                     "scores": {"accuracy": 4, "pedagogical_framing": 2, "currency": 5, "authority": 3, "license": 5},
                     "total": 19, "lowest": "pedagogical_framing", "license": "cc-by-sa"},
                    # Strong link_only tutorial: 17/20 content + 1 license = 18/25
                    {"url": "https://ibm.example/guide", "title": "Strong Guide", "track": "link_only",
                     "scores": {"accuracy": 5, "pedagogical_framing": 4, "currency": 4, "authority": 4, "license": 1},
                     "total": 18, "lowest": "license", "license": None},
                ]
                core.EVALS.write_text("\n".join(json.dumps(r) for r in rows) + "\n", encoding="utf-8")

                # Default sort_by="content" ranks 17/20 Strong Guide ABOVE 14/20 Med CC (even though 18 < 19 total).
                by_content = json.loads(core.ranked_resources(track="all", sort_by="content"))["resources"]
                self.assertEqual([r["title"] for r in by_content], ["Strong Guide", "Med CC", "Weak CC"])
                self.assertEqual([r["content_total"] for r in by_content], [17, 14, 11])

                # sort_by="total" preserves raw 25-point ordering.
                by_total = json.loads(core.ranked_resources(track="all", sort_by="total"))["resources"]
                self.assertEqual([r["title"] for r in by_total], ["Med CC", "Strong Guide", "Weak CC"])

                # min_content_total=12 blocks Weak CC (11/20) even though it hits 16/25 total.
                filtered = json.loads(core.ranked_resources(min_total=16, min_content_total=12, track="reusable"))["resources"]
                self.assertEqual([r["title"] for r in filtered], ["Med CC"])
            finally:
                core.EVALS = orig_evals

    def test_llm_request_body_ollama_vs_vllm(self):
        import sys
        hpc_dir = str(Path(__file__).resolve().parent.parent / "hpc")
        if hpc_dir not in sys.path:
            sys.path.insert(0, hpc_dir)
        import curate_batch
        ol_body, is_native = curate_batch.build_llm_request_body(
            "http://127.0.0.1:11434/api/chat", "qwen3.5:9b", "hi", max_tokens=1024
        )
        self.assertTrue(is_native)
        self.assertIs(ol_body["think"], False)
        self.assertEqual(ol_body["options"]["num_predict"], 1024)

        vllm_body, is_native = curate_batch.build_llm_request_body(
            "http://127.0.0.1:8000/v1/chat/completions", "Qwen/Qwen3.5-27B", "hi",
            max_tokens=1024, disable_thinking=True,
        )
        self.assertFalse(is_native)
        self.assertEqual(vllm_body["max_tokens"], 1024)
        self.assertEqual(vllm_body["chat_template_kwargs"], {"enable_thinking": False})

    def test_registry_batched_atomic_save(self):
        with tempfile.TemporaryDirectory() as tmp:
            _, reg = make(tmp)
            reg.admit("https://a.org/1", "cc-by", "openalex", "One", save=False)
            reg.admit("https://a.org/2", "cc-by-sa", "wikipedia", "Two", save=False)
            self.assertFalse(reg.path.exists())
            reg.save()
            self.assertTrue(reg.path.exists())
            self.assertEqual([p.name for p in Path(tmp).glob("*.tmp")], [])
            reloaded = Registry(reg.path)
            self.assertEqual(reloaded.lookup("https://a.org/2")["title"], "Two")

    def test_direct_content_type_and_json_extractor(self):
        import core, sys
        self.assertTrue(core._is_text_content_type("text/html; charset=utf-8"))
        self.assertTrue(core._is_text_content_type("application/xhtml+xml"))
        self.assertFalse(core._is_text_content_type("application/pdf"))
        self.assertFalse(core._is_text_content_type("application/octet-stream"))

        hpc_dir = str(Path(__file__).resolve().parent.parent / "hpc")
        if hpc_dir not in sys.path:
            sys.path.insert(0, hpc_dir)
        import curate_batch
        raw = '<think>reasoning {ignored}</think> Here is JSON: {"relevant": true, "reason": "ok"} note {extra}'
        self.assertEqual(curate_batch.extract_json_object(raw), {"relevant": True, "reason": "ok"})


if __name__ == "__main__":
    unittest.main()
