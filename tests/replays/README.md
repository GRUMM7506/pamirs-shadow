# Replay recordings and world profiles

The public tests in e2e/replay.spec.ts replay the genuine Classic95 route to c_tower and the first guardian (Serpent), including the exact state hash and touch-camera parity. They explicitly select Classic and assert a 95-room registry. The two root JSON recordings are restored byte-for-byte from published commit 2fef9925625f6564ec578f0cc13b2a362e1dcec9:

| Fixture | Frames | Git blob |
|---|---:|---|
| zone1.json | 1248 | 92bb6d9a8707667b78db1ab08aa00adb4b7d2be9 |
| boss1.json | 2945 | a30814ceaf21e5c0296088bf6a22d28c65ed9396 |

These are not newly generated expectations. The intermediate-world snapshots which had replaced those recordings are stored unchanged under archive169/ for provenance and independent local diagnostics. They are byte-identical to Dec 13 Neon Dushanbe room-edit commit f4f8365 and the corresponding files in release candidate 0704dada507f870953838e2ecd996a86c1ce3415.

| Intermediate snapshot | Frames | Git blob |
|---|---:|---|
| archive169/zone1.json | 1268 | a15bc75a602b635d35d50b73462515cc76b37f45 |
| archive169/boss1.json | 2945 | 82096ac879f45e3975577e6a646bac81998fb5df |

The original Classic roof and antenna have different authored geometry, and the original boss arena has fewer live entities. The intermediate route masks are not a valid golden baseline for Classic95. These historical copies must not be substituted for either public map, and there is no implied assertion that every old archive snapshot is reproducible under the current engine. No public replay is moved to the archive test job.

Run the existing public test contracts with Playwright from a production build. To replay a historical copy for diagnosis, explicitly select localhost ?world=archive169&play=1 and feed those recorded masks to the same dev replay API; report the actual result, including any mismatch. Preserve the exact original source inputs when investigating differences instead of re-recording a red fixture automatically.
