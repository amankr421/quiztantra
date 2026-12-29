# Official content inventory · v5

Aggregate snapshot from local D1. No applicant, account or personal content is included. Run `npm run content:ledger` after staging. Numbers describe pending rows unless marked otherwise. A distinct fingerprint does not establish educational independence.

Database size 30789632 logical bytes. Quick check ok. Foreign key violations 0.

16697 pending records, 16697 IDs and 16697 prompt fingerprints. 0 official questions published. 0 live official tests. 615 staged tests.

The initial minimum is 50 standalone questions per study subject or preparation track. Direct counts use the primary subject tag. Shared counts include selected related papers. New direct counts identify edition 5 additions within the direct column. A record counts once per pool. Pools overlap and must not be added together. Vocabulary, award records, computing recall and generated drills are excluded from this check. The launch snapshot includes pending packs only.

## Standalone question coverage

| subject | total | Easy | Medium | Hard | direct | shared | newDirect |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Computer Science Fundamentals | 50 | 18 | 18 | 14 | 10 | 40 | 0 |
| C programming | 70 | 28 | 24 | 18 | 70 | 0 | 0 |
| C++ and OOP | 70 | 28 | 24 | 18 | 70 | 0 | 0 |
| Java | 79 | 31 | 27 | 21 | 79 | 0 | 0 |
| Python | 161 | 62 | 74 | 25 | 161 | 0 | 0 |
| Data Structures and Algorithms | 59 | 10 | 23 | 26 | 59 | 0 | 0 |
| DBMS and SQL | 63 | 22 | 18 | 23 | 63 | 0 | 0 |
| Operating Systems | 50 | 20 | 20 | 10 | 40 | 10 | 30 |
| Computer Networks | 50 | 20 | 20 | 10 | 40 | 10 | 30 |
| Web Development | 147 | 42 | 83 | 22 | 147 | 0 | 0 |
| Data Science | 50 | 18 | 18 | 14 | 10 | 40 | 0 |
| AI and ML theory | 50 | 20 | 20 | 10 | 50 | 0 | 38 |
| Data Mining and Warehousing | 50 | 20 | 20 | 10 | 50 | 0 | 40 |
| Cloud Computing | 50 | 20 | 20 | 10 | 50 | 0 | 35 |
| Cyber Security | 50 | 20 | 20 | 10 | 50 | 0 | 40 |
| IoT and Embedded Systems | 50 | 20 | 20 | 10 | 50 | 0 | 40 |
| Quantitative Aptitude | 710 | 284 | 249 | 177 | 710 | 0 | 0 |
| Logical Reasoning | 50 | 20 | 20 | 10 | 40 | 10 | 30 |
| Mathematics | 610 | 244 | 214 | 152 | 610 | 0 | 0 |
| English and Verbal Ability | 110 | 38 | 38 | 34 | 10 | 100 | 0 |
| General Knowledge | 120 | 48 | 48 | 24 | 10 | 110 | 0 |
| General Science | 72 | 28 | 28 | 16 | 10 | 62 | 0 |
| Statistics | 50 | 18 | 18 | 14 | 40 | 10 | 0 |
| Grammar | 100 | 34 | 34 | 32 | 10 | 90 | 0 |
| Algebra | 130 | 52 | 52 | 26 | 10 | 120 | 0 |
| Equations | 120 | 48 | 48 | 24 | 10 | 110 | 0 |
| Linear equations | 110 | 44 | 44 | 22 | 10 | 100 | 0 |
| Physics | 50 | 20 | 20 | 10 | 50 | 0 | 40 |
| Geography | 50 | 20 | 20 | 10 | 50 | 0 | 40 |
| History | 50 | 20 | 20 | 10 | 50 | 0 | 40 |
| Placement preparation | 50 | 20 | 18 | 12 | 50 | 0 | 0 |
| Banking | 50 | 20 | 20 | 10 | 10 | 40 | 0 |
| Railway | 50 | 20 | 20 | 10 | 10 | 40 | 0 |
| SSC | 50 | 18 | 18 | 14 | 10 | 40 | 0 |
| GATE | 60 | 24 | 22 | 14 | 10 | 50 | 0 |
| UPSC | 50 | 20 | 20 | 10 | 10 | 40 | 0 |
| CTET | 50 | 20 | 20 | 10 | 10 | 40 | 0 |
| STET | 50 | 20 | 20 | 10 | 10 | 40 | 0 |
| CUET | 50 | 20 | 20 | 10 | 10 | 40 | 0 |

## Edition 5 topics

| subject | difficulty | questions | topics |
| --- | --- | --- | --- |
| AI and ML theory | Easy | 16 | prediction, features, training, validation, loss, squared error, classification, accuracy, supervision, reward, tree, nearest neighbour, underfit, overfit, generative, human review |
| AI and ML theory | Medium | 14 | precision, specificity, imbalance, encoding, normalization, regularization, step size, folds, group split, drift, ensemble, calibration, activation, distance ties |
| AI and ML theory | Hard | 8 | f score, cost, balanced accuracy, pruning, base rate, search, minimax, distribution mix |
| Cloud Computing | Easy | 14 | metering, regions, elastic storage, ephemeral disk, managed database, containers, functions, read replicas, monitoring, tags, bandwidth, deployment, health checks, cold start |
| Cloud Computing | Medium | 14 | availability budget, concurrency, queue age, poison messages, rollout, rollback, connection pools, autoscaling lag, cache invalidation, replication delay, load shedding, durability, lifecycle, quota |
| Cloud Computing | Hard | 7 | redundancy, serial path, break even, egress tiers, retry amplification, fault domains, restore chain |
| Computer Networks | Easy | 6 | switch, address lease, gateway, duplex, latency, broadcast |
| Computer Networks | Medium | 16 | ttl, tcp sequence, flow control, datagrams, mtu, address resolution, ipv6, nat, prefix choice, dns cache, jitter, loop, multiplexing, loss, handshake, framing |
| Computer Networks | Hard | 8 | fragmentation, pipelining, stop and wait, route aggregation, product, queue delay, reassembly, path choice |
| Cyber Security | Easy | 16 | phishing, updates, screen lock, password storage, factors, backup, sharing, redaction, inventory, classification, authenticity, privacy, availability, integrity, removable media, reporting |
| Cyber Security | Medium | 16 | access review, default deny, session expiry, tenant boundary, retention, pseudonyms, restore drills, vendor access, log correlation, monitoring, risk ranking, resilience, incident roles, evidence, consent, privileged action |
| Cyber Security | Hard | 8 | restore objective, conflicting grants, role composition, notification scope, residual risk, revocation, metrics, continuity |
| Data Mining and Warehousing | Easy | 16 | sales fact, dimension, calendar, slice, drill, rollup, measure, identifier, cleaning, staging, basket, pattern, outlier, grouping, lineage, refresh |
| Data Mining and Warehousing | Medium | 16 | surrogate, conformance, role playing, overwrite, late arrival, bridge, factless, snapshot, incremental, deduplication, sparsity, binning, distance, centroid, scaling, density |
| Data Mining and Warehousing | Hard | 8 | weighted ratio, allocation, fanout, temporal join, basket overlap, rule direction, silhouette, incremental tie |
| Geography | Easy | 16 | hemisphere, equator, longitude, legend, orientation, tributary, divide, delta, erosion, weather, evaporation, coast, density, migration, relief model, resources |
| Geography | Medium | 16 | map distance, scale comparison, interval, aspect, local noon, season, sea breeze, rain shadow, aquifer, floodplain, soil, urban heat, population change, land share, imagery, map choice |
| Geography | Hard | 8 | population weighting, catchment, water balance, area scale, dateline, lapse rate, crop yield, aggregation |
| History | Easy | 16 | century, decade, source choice, population, trade, oral account, script, authentication, monuments, chronicle, language, chronology, law, industrialization, movement, excavation |
| History | Medium | 16 | relative dating, reused materials, period boundaries, inscription, preservation, newspapers, economic change, administration, archives, transcription, photography, trade networks, causation, calendar, restoration, law and practice |
| History | Hard | 8 | dating interval, dating conflict, tax reconstruction, price index, demography, source linkage, comparative evidence, measurement change |
| IoT and Embedded Systems | Easy | 16 | transducer, digital input, analog input, output, nonvolatile, firmware, timers, interrupt input, units, clock, edge processing, polling, publish subscribe, watchdog, calibration, energy |
| IoT and Embedded Systems | Medium | 16 | pwm, frequency, aliasing, adc range, quantization, baud, bus addressing, spi, circular queue, sampling jitter, stale data, ordering, filter, bandwidth, timeouts, wear |
| IoT and Embedded Systems | Hard | 8 | battery, storage budget, clock drift, packet budget, scheduling, atomic read, backpressure, window lag |
| Logical Reasoning | Easy | 12 | alternation, deduction, reversal, exclusion, ordering, pairing, sequence, negation, conditional, calendar, directions, ratio logic |
| Logical Reasoning | Medium | 12 | necessary condition, quantifiers, exclusive choice, schedule, code, seating, ranking, overlap, transitivity, odd parity, sufficiency, family |
| Logical Reasoning | Hard | 6 | truth values, counting, pigeonholes, paths, constraints, deductive search |
| Operating Systems | Easy | 16 | boot, blocking, ready, kernel boundary, context, path, permissions, pipe, drivers, timer, cleanup, memory, buffer, parallelism, mode, spooling |
| Operating Systems | Medium | 6 | fork, copy on write, unlink, interrupts, translation, starvation |
| Operating Systems | Hard | 8 | effective access, inversion, condition variable, disk motion, allocation, resource safety, page table, synchronization |
| Physics | Easy | 16 | inertia, weight, force balance, friction, work, pressure, density, conduction, radiation, evaporation, reflection, refraction, sound, current, series, magnetism |
| Physics | Medium | 16 | kinetic energy, fall, braking, torque, balance, hydrostatic, floating, heating, phase change, parallel resistors, resistive power, energy billing, echo, lens, period, transformer |
| Physics | Hard | 8 | projectile, incline, efficiency, mixing, internal resistance, compound circuit, image distance, standing wave |

## Direct nodes including questions in cross-topic packs

| name | total | Easy | Medium | Hard | English | Hindi | Roman |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AI | 158 | 56 | 56 | 46 | 86 | 36 | 36 |
| Algebra | 118 | 40 | 40 | 38 | 46 | 36 | 36 |
| Algorithms | 407 | 146 | 139 | 122 | 335 | 36 | 36 |
| Aptitude | 710 | 284 | 249 | 177 | 700 | 0 | 10 |
| Banking | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Computer Science | 473 | 180 | 166 | 127 | 401 | 36 | 36 |
| CTET | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| CUET | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Data Science | 168 | 60 | 60 | 48 | 96 | 36 | 36 |
| English | 130 | 124 | 4 | 2 | 66 | 64 | 0 |
| Equations | 118 | 40 | 40 | 38 | 46 | 36 | 36 |
| GATE | 118 | 40 | 40 | 38 | 46 | 36 | 36 |
| General Knowledge | 10 | 4 | 4 | 2 | 0 | 10 | 0 |
| Geography | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| Grammar | 108 | 42 | 34 | 32 | 108 | 0 | 0 |
| History | 663 | 268 | 235 | 160 | 263 | 200 | 200 |
| Linear equations | 110 | 44 | 44 | 22 | 70 | 40 | 0 |
| Mathematics | 638 | 264 | 218 | 156 | 638 | 0 | 0 |
| Physics | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| Placement Preparation | 50 | 20 | 18 | 12 | 50 | 0 | 0 |
| Programming | 643 | 235 | 268 | 140 | 571 | 36 | 36 |
| Railway | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Reasoning | 148 | 52 | 52 | 44 | 66 | 46 | 36 |
| Science | 22 | 8 | 8 | 6 | 12 | 0 | 10 |
| SSC | 40 | 14 | 14 | 12 | 40 | 0 | 0 |
| Statistics | 100 | 34 | 34 | 32 | 90 | 10 | 0 |
| STET | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| UPSC | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Vocabulary and Terminology | 11605 | 4620 | 4100 | 2885 | 11605 | 0 | 0 |

## Source families

| origin | total | Easy | Medium | Hard | English | Hindi | Roman |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Adapted technical | 355 | 110 | 176 | 69 | 355 | 0 | 0 |
| Authored problems | 1408 | 547 | 529 | 332 | 1318 | 70 | 20 |
| Award records | 613 | 248 | 215 | 150 | 213 | 200 | 200 |
| Computing recall | 24 | 10 | 8 | 6 | 24 | 0 | 0 |
| Generated exercises | 1232 | 424 | 404 | 404 | 584 | 324 | 324 |
| Shared vocabulary | 160 | 160 | 0 | 0 | 96 | 64 | 0 |
| WordNet terms | 11605 | 4620 | 4100 | 2885 | 11605 | 0 | 0 |
| Worked arithmetic | 1300 | 520 | 455 | 325 | 1300 | 0 | 0 |

## Formats

| format | n |
| --- | --- |
| boolean | 1008 |
| multiple | 20 |
| number | 1099 |
| short | 604 |
| single | 13966 |

## Language of prompts

| language | n |
| --- | --- |
| en | 15495 |
| hi | 658 |
| roman | 544 |

## Pending test lengths

| size | n |
| --- | --- |
| 2 | 1 |
| 3 | 1 |
| 5 | 1 |
| 6 | 1 |
| 8 | 4 |
| 9 | 1 |
| 10 | 132 |
| 11 | 1 |
| 12 | 2 |
| 13 | 1 |
| 14 | 2 |
| 15 | 4 |
| 16 | 13 |
| 17 | 12 |
| 18 | 11 |
| 20 | 21 |
| 21 | 1 |
| 22 | 2 |
| 23 | 1 |
| 24 | 3 |
| 25 | 10 |
| 26 | 4 |
| 27 | 7 |
| 28 | 5 |
| 29 | 24 |
| 30 | 35 |
| 31 | 3 |
| 32 | 22 |
| 33 | 16 |
| 34 | 15 |
| 35 | 78 |
| 36 | 12 |
| 37 | 46 |
| 38 | 31 |
| 39 | 12 |
| 40 | 78 |
| 50 | 2 |

Game figures below overlap. Choice includes single and boolean items before mode-specific checks. Pairs and spellings are upper bounds before checking ambiguity, board size and selected difficulty. Public access requires release.

## Staged game candidates

| choice | code | math | boolean | pairs | spellings |
| --- | --- | --- | --- | --- | --- |
| 14974 | 1061 | 702 | 1008 | 604 | 604 |

## Study groups by leading tag

| topic | total | Easy | Medium | Hard | English | Hindi | Roman |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AI | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| AI and ML theory | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| Algebra | 118 | 40 | 40 | 38 | 46 | 36 | 36 |
| Arithmetic sprint | 12 | 4 | 4 | 4 | 12 | 0 | 0 |
| Banking | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Building words | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| C programming | 70 | 28 | 24 | 18 | 70 | 0 | 0 |
| C++ and OOP | 70 | 28 | 24 | 18 | 70 | 0 | 0 |
| CTET | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| CUET | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Character traits | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| Cloud Computing | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| Computer Networks | 40 | 10 | 20 | 10 | 40 | 0 | 0 |
| Computer Science Fundamentals | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Computer science | 30 | 10 | 10 | 10 | 30 | 0 | 0 |
| Computing recall | 24 | 10 | 8 | 6 | 24 | 0 | 0 |
| Control flow | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| Counting vocabulary | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| Cyber Security | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| DBMS and SQL | 63 | 22 | 18 | 23 | 63 | 0 | 0 |
| Data | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| Data Mining and Warehousing | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| Data Science | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Data Structures and Algorithms | 59 | 10 | 23 | 26 | 59 | 0 | 0 |
| Data handling | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| English and Verbal Ability | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| English grammar | 90 | 30 | 30 | 30 | 90 | 0 | 0 |
| Equation | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| Equations | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| GATE | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Gates | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| General Knowledge | 10 | 4 | 4 | 2 | 0 | 10 | 0 |
| General Science | 10 | 4 | 4 | 2 | 0 | 0 | 10 |
| Geography | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| Geometry vocabulary | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| Grammar | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Grammar toolkit | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| History | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| How things move | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| IoT and Embedded Systems | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| JS | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| Java | 79 | 31 | 27 | 21 | 79 | 0 | 0 |
| Library skills | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| Linear equations | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Logic | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| Logical Reasoning | 40 | 16 | 16 | 8 | 30 | 10 | 0 |
| Mathematics | 610 | 244 | 214 | 152 | 610 | 0 | 0 |
| Operating Systems | 40 | 20 | 10 | 10 | 40 | 0 | 0 |
| Physics | 50 | 20 | 20 | 10 | 50 | 0 | 0 |
| Placement preparation | 50 | 20 | 18 | 12 | 50 | 0 | 0 |
| Precision in writing | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| Python | 161 | 62 | 74 | 25 | 161 | 0 | 0 |
| Quantitative Aptitude | 710 | 284 | 249 | 177 | 700 | 0 | 10 |
| Railway | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Reading stories | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| SQL | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| SSC | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| SSC aptitude | 30 | 10 | 10 | 10 | 30 | 0 | 0 |
| STET | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Scan | 108 | 36 | 36 | 36 | 36 | 36 | 36 |
| Scientific reasoning | 12 | 4 | 4 | 4 | 12 | 0 | 0 |
| Sounds | 8 | 8 | 0 | 0 | 8 | 0 | 0 |
| Statistics | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| UPSC | 10 | 4 | 4 | 2 | 10 | 0 | 0 |
| Vocabulary and Terminology | 11605 | 4620 | 4100 | 2885 | 11605 | 0 | 0 |
| Web Development | 147 | 42 | 83 | 22 | 147 | 0 | 0 |
| algorithms | 40 | 20 | 20 | 0 | 40 | 0 | 0 |
| history of awards | 613 | 248 | 215 | 150 | 213 | 200 | 200 |
| javascript | 200 | 80 | 60 | 60 | 200 | 0 | 0 |
| math | 100 | 40 | 40 | 20 | 60 | 40 | 0 |
| statistics | 90 | 30 | 30 | 30 | 80 | 10 | 0 |
| खेलकूद | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| गणित | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| दिशाएँ और स्थान | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| प्रकृति के शब्द | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| विज्ञान | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| विद्यालय | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| व्यापार | 8 | 8 | 0 | 0 | 0 | 8 | 0 |
| समय | 8 | 8 | 0 | 0 | 0 | 8 | 0 |

## Coverage outside terminology, award recall and generated exercises

| name | authored | Hindi | Roman |
| --- | --- | --- | --- |
| AI | 48 | 0 | 0 |
| Algebra | 10 | 0 | 0 |
| Algorithms | 50 | 0 | 0 |
| Aptitude | 10 | 0 | 10 |
| Banking | 10 | 0 | 0 |
| Computer Science | 325 | 0 | 0 |
| CTET | 10 | 0 | 0 |
| CUET | 10 | 0 | 0 |
| Data Science | 60 | 0 | 0 |
| English | 10 | 0 | 0 |
| Equations | 10 | 0 | 0 |
| GATE | 10 | 0 | 0 |
| General Knowledge | 10 | 10 | 0 |
| Geography | 50 | 0 | 0 |
| Grammar | 100 | 0 | 0 |
| History | 50 | 0 | 0 |
| Linear equations | 110 | 40 | 0 |
| Mathematics | 22 | 0 | 0 |
| Physics | 50 | 0 | 0 |
| Placement Preparation | 50 | 0 | 0 |
| Programming | 231 | 0 | 0 |
| Railway | 10 | 0 | 0 |
| Reasoning | 40 | 10 | 0 |
| Science | 22 | 0 | 10 |
| SSC | 40 | 0 | 0 |
| Statistics | 40 | 10 | 0 |
| STET | 10 | 0 | 0 |
| UPSC | 10 | 0 | 0 |
| Vocabulary and Terminology | 0 | 0 | 0 |

## Edition 4 by subject

| subject | total | Easy | Medium | Hard | English | Hindi | Roman |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AI and ML theory | 2 | 0 | 2 | 0 | 2 | 0 | 0 |
| C programming | 60 | 24 | 21 | 15 | 60 | 0 | 0 |
| C++ and OOP | 60 | 24 | 21 | 15 | 60 | 0 | 0 |
| Cloud Computing | 5 | 2 | 2 | 1 | 5 | 0 | 0 |
| DBMS and SQL | 53 | 18 | 15 | 20 | 53 | 0 | 0 |
| Data Structures and Algorithms | 49 | 6 | 19 | 24 | 49 | 0 | 0 |
| Java | 69 | 27 | 24 | 18 | 69 | 0 | 0 |
| Mathematics | 600 | 240 | 210 | 150 | 600 | 0 | 0 |
| Python | 151 | 58 | 71 | 22 | 151 | 0 | 0 |
| Quantitative Aptitude | 700 | 280 | 245 | 175 | 700 | 0 | 0 |
| Web Development | 137 | 38 | 79 | 20 | 137 | 0 | 0 |

## Edition 4 by subject and topic

| syllabus | total | Easy | Medium | Hard | English | Hindi | Roman |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AI and ML theory,AI Engineering | 2 | 0 | 2 | 0 | 2 | 0 | 0 |
| C programming,alias struct | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,arithmetic conversion | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,array count | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,array pointer | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,binary search | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,bit extraction | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,bit field | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,bit mask | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,block scope | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,break | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,chained comparison | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,character arithmetic | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,character location | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,comma operator | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,compound division | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,compound literal | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,compound product | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,conditional | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,continue | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,copy overlap | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,dangling else | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,decimal conversion | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,embedded zero | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,enum | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,fallthrough | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,formatted length | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,increment | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,increment target | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,indexing | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,indirection | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,left shift | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,logical negation | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,matrix | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,narrow mask | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,negative remainder | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,nested conditional | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,nested loops | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,pointer increment | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,pointer offsets | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,population count | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,precedence | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,prefix comparison | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,prefix decrement | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,quotient | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,relational | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,remainder condition | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,right association | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,sentinel | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,short circuit or | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,single iteration | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,sscanf | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,static duration | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,string length | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,string spans | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C programming,structure copy | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,structure field | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,swap | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,switch | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C programming,toggling | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C programming,unsigned wrap | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,accumulate | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,append | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,assignment by tie | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,binding syntax | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,bitset | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,boolean formatting | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,class dispatch | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,count predicate | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,custom comparator | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,default argument | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,default dispatch | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,dequeue | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,erase range | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,erase remove | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,exception unwinding | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,fill | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,fixed array | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,fold type | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,iterator validity | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,list initialization | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,literal type | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,lower bound | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,map insert | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,map order | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,map overwrite | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,merge | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,min element | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,missing key | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,move ownership | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,multiset | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,mutable lambda | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,next permutation | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,overloaded choice | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,pair | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,partial sum | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,pointer owner | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,priority queue | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,queue | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,range reference | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,reference capture | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,reference wrapper | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,reserve | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,reverse iterator | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,rotation | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,set uniqueness | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,shared ownership | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,sorting | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,stack | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,stream parsing | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,string erase | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,string size | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,strings | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,swap | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,transform | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,tuple | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| C++ and OOP,unique range | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,upper bound | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| C++ and OOP,vector bool | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,virtual base | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| C++ and OOP,weak ownership | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Cloud Computing,System Design | 5 | 2 | 2 | 1 | 5 | 0 | 0 |
| DBMS and SQL,Databases & SQL | 3 | 3 | 0 | 0 | 3 | 0 | 0 |
| DBMS and SQL,aggregate ordering | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,all versus known | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,anti join | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,arithmetic | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,boolean sum | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,branch | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,closed interval | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,comparison | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,conditional aggregation | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,conditional minimum | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,correlated maximum | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,cross join | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,dense ranking | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,distinct total | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,duplicate pairs | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,existence | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,following row | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,grouped filter | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,grouped window | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,integer division | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,last value | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,left join | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,mean | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,membership | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,missing score | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,missing values | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,modulo | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,moving frame | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,null-safe equality | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,offset | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,operator order | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,pair generation | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,patterns | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,peer frame | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,preceding row | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,ranking | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,removal | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,row number | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,running total | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,scalar function | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,scalar subquery | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,self join | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,sorting | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,spread | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,substitution | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,tiles | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| DBMS and SQL,totals | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,unique values | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| DBMS and SQL,unknown membership | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| DBMS and SQL,window after filter | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Data Structures and Algorithms,data structures,Python | 2 | 0 | 2 | 0 | 2 | 0 | 0 |
| Data Structures and Algorithms,divide and conquer,Python | 2 | 1 | 1 | 0 | 2 | 0 | 0 |
| Data Structures and Algorithms,dynamic programming,Python | 12 | 1 | 2 | 9 | 12 | 0 | 0 |
| Data Structures and Algorithms,greedy methods,Python | 4 | 1 | 3 | 0 | 4 | 0 | 0 |
| Data Structures and Algorithms,matrix,Python | 2 | 0 | 0 | 2 | 2 | 0 | 0 |
| Data Structures and Algorithms,searches,Python | 9 | 2 | 5 | 2 | 9 | 0 | 0 |
| Data Structures and Algorithms,slidingwindow,Java | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Data Structures and Algorithms,sorts,Python | 17 | 1 | 5 | 11 | 17 | 0 | 0 |
| Java,NaN | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,alias evaluation | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,arithmetic | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,array alias | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,array sort | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,bitmanipulation | 4 | 3 | 1 | 0 | 4 | 0 | 0 |
| Java,booleans | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,boxed null | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,builder | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,builder identity | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,capture | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,casting | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,character access | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,comparison | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,concatenation | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,conditional promotion | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,contains | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,conversions | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,deque | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,empty check | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,enum | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,equality | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,evaluation order | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,exception order | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,field hiding | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,finally return | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,for loop | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,generics | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,hash set | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,immutable wrapper | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,initialization | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,integer overflow | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,last index | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,list positions | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,long arithmetic | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,map default | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,map size | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,merging | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,modular clock | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,nested alias | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,object defaults | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,object removal | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,optional map | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,overload resolution | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,record equality | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,reduction | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,remove overload | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,replace | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,shift sign | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,short circuit | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,signed zero | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,sorted set | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,split | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,stream laziness | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,streams | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,string code points | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,string pool | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,string repetition | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,string slicing | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Java,strings | 3 | 0 | 1 | 2 | 3 | 0 | 0 |
| Java,sublist | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,unsigned shift | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Java,virtual call | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| Java,wrapper conversion | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| Mathematics,Calendars and totals | 100 | 40 | 35 | 25 | 100 | 0 | 0 |
| Mathematics,Combining quantities | 100 | 40 | 35 | 25 | 100 | 0 | 0 |
| Mathematics,Comparisons | 100 | 40 | 35 | 25 | 100 | 0 | 0 |
| Mathematics,Fractional quantities | 100 | 40 | 35 | 25 | 100 | 0 | 0 |
| Mathematics,Grouping and distribution | 100 | 40 | 35 | 25 | 100 | 0 | 0 |
| Mathematics,Measurement | 100 | 40 | 35 | 25 | 100 | 0 | 0 |
| Python | 6 | 3 | 2 | 1 | 6 | 0 | 0 |
| Python,Function tracing | 64 | 26 | 25 | 13 | 64 | 0 | 0 |
| Python,bit manipulation | 18 | 7 | 11 | 0 | 18 | 0 | 0 |
| Python,conversions | 13 | 5 | 6 | 2 | 13 | 0 | 0 |
| Python,physics | 1 | 0 | 1 | 0 | 1 | 0 | 0 |
| Python,strings | 13 | 6 | 6 | 1 | 13 | 0 | 0 |
| Pythons | 36 | 11 | 20 | 5 | 36 | 0 | 0 |
| Quantitative Aptitude,Budgets and balances | 116 | 46 | 41 | 29 | 116 | 0 | 0 |
| Quantitative Aptitude,Discounts and percentages | 118 | 47 | 41 | 30 | 118 | 0 | 0 |
| Quantitative Aptitude,Elapsed time | 117 | 47 | 41 | 29 | 117 | 0 | 0 |
| Quantitative Aptitude,Motion and distance | 117 | 47 | 41 | 29 | 117 | 0 | 0 |
| Quantitative Aptitude,Purchases and unit costs | 115 | 46 | 40 | 29 | 115 | 0 | 0 |
| Quantitative Aptitude,Work and rates | 117 | 47 | 41 | 29 | 117 | 0 | 0 |
| Web Development,CSS | 3 | 1 | 2 | 0 | 3 | 0 | 0 |
| Web Development,HTTP & APIs | 3 | 1 | 1 | 1 | 3 | 0 | 0 |
| Web Development,JavaScript | 106 | 26 | 62 | 18 | 106 | 0 | 0 |
| Web Development,Node.js | 6 | 3 | 3 | 0 | 6 | 0 | 0 |
| Web Development,React | 6 | 2 | 4 | 0 | 6 | 0 | 0 |
| Web Development,TypeScript | 6 | 2 | 3 | 1 | 6 | 0 | 0 |
| Web Development,Web Platform | 7 | 3 | 4 | 0 | 7 | 0 | 0 |

## Pending test manifest

| pack | category | title | language | difficulty | questions | minutes | penalty |
| --- | --- | --- | --- | --- | --- | --- | --- |
| applied-ai | AI | AI and ML theory · Model evaluation | en | Medium | 10 | 20 | 0 |
| applied-core-ai | AI | AI and ML theory · Applied assessment | en | Medium | 38 | 57 | 0 |
| course-prep-ai-and-ml-theory-1 | AI | AI and ML theory · Interview cases 1 | en | Medium | 2 | 5 | 0 |
| rules-4-0-en | AI | Classifying four-bit records · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-4-0-hi | AI | Classifying four-bit records · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-4-0-roman | AI | Classifying four-bit records · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-4-1-en | AI | Classifying four-bit records · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-4-1-hi | AI | Classifying four-bit records · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-4-1-roman | AI | Classifying four-bit records · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-4-2-en | AI | Classifying four-bit records · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-4-2-hi | AI | Classifying four-bit records · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-4-2-roman | AI | Classifying four-bit records · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| applied-algebra | Algebra | Algebra · Structure and identities | en | Medium | 10 | 20 | 0 |
| rules-23-0-en | Algebra | Boolean algebra · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-23-0-hi | Algebra | Boolean algebra · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-23-0-roman | Algebra | Boolean algebra · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-23-1-en | Algebra | Boolean algebra · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-23-1-hi | Algebra | Boolean algebra · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-23-1-roman | Algebra | Boolean algebra · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-23-2-en | Algebra | Boolean algebra · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-23-2-hi | Algebra | Boolean algebra · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-23-2-roman | Algebra | Boolean algebra · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| applied-dsa | Algorithms | Data Structures and Algorithms · Interview cases | en | Medium | 10 | 22 | 0 |
| course-algorithm-dsa-1 | Algorithms | Data Structures and Algorithms · Algorithm walkthroughs 1 | en | Medium | 16 | 41 | 0.25 |
| course-algorithm-dsa-2 | Algorithms | Data Structures and Algorithms · Algorithm walkthroughs 2 | en | Medium | 17 | 40 | 0 |
| course-algorithm-dsa-3 | Algorithms | Data Structures and Algorithms · Algorithm walkthroughs 3 | en | Hard | 16 | 42 | 0.25 |
| decisions | Algorithms | Reasoning about ordered data | en | Easy | 10 | 10 | 0 |
| invariants | Algorithms | Algorithm claims and counterexamples | en | Medium | 10 | 20 | 0 |
| js-trace-1 | Algorithms | JavaScript fundamentals · Revision | en | Easy | 30 | 40 | 0.25 |
| js-trace-2 | Algorithms | JavaScript traces · Medium · Set 1 | en | Medium | 20 | 40 | 0.25 |
| js-trace-3 | Algorithms | JavaScript traces · Hard · Set 1 | en | Hard | 20 | 60 | 0.25 |
| js-trace-4 | Algorithms | JavaScript fundamentals · Full mock | en | Easy | 50 | 65 | 0.25 |
| js-trace-5 | Algorithms | JavaScript traces · Medium · Set 2 | en | Medium | 20 | 40 | 0.25 |
| js-trace-6 | Algorithms | JavaScript traces · Hard · Set 2 | en | Hard | 20 | 60 | 0.25 |
| js-trace-8 | Algorithms | JavaScript traces · Medium · Set 3 | en | Medium | 20 | 40 | 0.25 |
| js-trace-9 | Algorithms | JavaScript traces · Hard · Set 3 | en | Hard | 20 | 60 | 0.25 |
| rules-24-0-en | Algorithms | Algorithm traces · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-24-0-hi | Algorithms | Algorithm traces · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-24-0-roman | Algorithms | Algorithm traces · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-24-1-en | Algorithms | Algorithm traces · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-24-1-hi | Algorithms | Algorithm traces · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-24-1-roman | Algorithms | Algorithm traces · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-24-2-en | Algorithms | Algorithm traces · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-24-2-hi | Algorithms | Algorithm traces · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-24-2-roman | Algorithms | Algorithm traces · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| select | Algorithms | Algorithms · Select every valid case | en | Medium | 10 | 20 | 0 |
| terms | Algorithms | Algorithms · Complete the term | en | Easy | 10 | 10 | 0 |
| applied-apt | Aptitude | Quantitative Aptitude · Placement practice | roman | Medium | 10 | 20 | 0 |
| course-quant-10-1 | Aptitude | Quantitative Aptitude · Applied word problems 1 | en | Easy | 29 | 38 | 0 |
| course-quant-10-10 | Aptitude | Quantitative Aptitude · Applied word problems 10 | en | Easy | 29 | 48 | 0 |
| course-quant-10-11 | Aptitude | Quantitative Aptitude · Applied word problems 11 | en | Medium | 29 | 63 | 0 |
| course-quant-10-12 | Aptitude | Quantitative Aptitude · Applied word problems 12 | en | Medium | 29 | 63 | 0 |
| course-quant-10-13 | Aptitude | Quantitative Aptitude · Applied word problems 13 | en | Medium | 29 | 63 | 0 |
| course-quant-10-14 | Aptitude | Quantitative Aptitude · Applied word problems 14 | en | Medium | 29 | 63 | 0 |
| course-quant-10-15 | Aptitude | Quantitative Aptitude · Applied word problems 15 | en | Medium | 30 | 65 | 0 |
| course-quant-10-16 | Aptitude | Quantitative Aptitude · Applied word problems 16 | en | Medium | 29 | 63 | 0 |
| course-quant-10-17 | Aptitude | Quantitative Aptitude · Applied word problems 17 | en | Medium | 29 | 63 | 0 |
| course-quant-10-18 | Aptitude | Quantitative Aptitude · Applied word problems 18 | en | Medium | 29 | 63 | 0 |
| course-quant-10-19 | Aptitude | Quantitative Aptitude · Applied word problems 19 | en | Hard | 29 | 87 | 0.25 |
| course-quant-10-2 | Aptitude | Quantitative Aptitude · Applied word problems 2 | en | Easy | 29 | 38 | 0 |
| course-quant-10-20 | Aptitude | Quantitative Aptitude · Applied word problems 20 | en | Hard | 29 | 87 | 0.25 |
| course-quant-10-21 | Aptitude | Quantitative Aptitude · Applied word problems 21 | en | Hard | 30 | 90 | 0.25 |
| course-quant-10-22 | Aptitude | Quantitative Aptitude · Applied word problems 22 | en | Hard | 29 | 87 | 0.25 |
| course-quant-10-23 | Aptitude | Quantitative Aptitude · Applied word problems 23 | en | Hard | 29 | 87 | 0.25 |
| course-quant-10-24 | Aptitude | Quantitative Aptitude · Applied word problems 24 | en | Hard | 29 | 87 | 0.25 |
| course-quant-10-3 | Aptitude | Quantitative Aptitude · Applied word problems 3 | en | Easy | 30 | 39 | 0 |
| course-quant-10-4 | Aptitude | Quantitative Aptitude · Applied word problems 4 | en | Easy | 29 | 38 | 0 |
| course-quant-10-5 | Aptitude | Quantitative Aptitude · Applied word problems 5 | en | Easy | 29 | 38 | 0 |
| course-quant-10-6 | Aptitude | Quantitative Aptitude · Applied word problems 6 | en | Easy | 29 | 38 | 0 |
| course-quant-10-7 | Aptitude | Quantitative Aptitude · Applied word problems 7 | en | Easy | 29 | 38 | 0 |
| course-quant-10-8 | Aptitude | Quantitative Aptitude · Applied word problems 8 | en | Easy | 29 | 38 | 0 |
| course-quant-10-9 | Aptitude | Quantitative Aptitude · Applied word problems 9 | en | Easy | 30 | 39 | 0 |
| applied-bank | Banking | Banking · Account reconciliation | en | Medium | 10 | 18 | 0 |
| applied-cloud | Computer Science | Cloud Computing · Service design | en | Medium | 10 | 16 | 0 |
| applied-core-cloud | Computer Science | Cloud Computing · Applied assessment | en | Medium | 35 | 53 | 0 |
| applied-core-iot | Computer Science | IoT and Embedded Systems · Applied assessment | en | Medium | 40 | 60 | 0 |
| applied-core-net | Computer Science | Computer Networks · Applied assessment | en | Medium | 30 | 50 | 0 |
| applied-core-os | Computer Science | Operating Systems · Applied assessment | en | Medium | 30 | 45 | 0 |
| applied-core-security | Computer Science | Cyber Security · Applied assessment | en | Medium | 40 | 60 | 0 |
| applied-cs | Computer Science | Computer Science Fundamentals · BCA foundations | en | Medium | 10 | 15 | 0 |
| applied-iot | Computer Science | IoT and Embedded Systems · Sensors and devices | en | Medium | 10 | 20 | 0 |
| applied-memory | Computer Science | Computing recall · Memory and spelling | en | Easy | 24 | 12 | 0 |
| applied-net | Computer Science | Computer Networks · Delivery and routing | en | Medium | 10 | 18 | 0 |
| applied-os | Computer Science | Operating Systems · Process and memory decisions | en | Medium | 10 | 20 | 0 |
| applied-security | Computer Science | Cyber Security · Defensive design | en | Medium | 10 | 16 | 0 |
| applied-sql | Computer Science | DBMS and SQL · SQLite query results | en | Medium | 10 | 25 | 0 |
| course-prep-cloud-computing-1 | Computer Science | Cloud Computing · Interview cases 1 | en | Medium | 5 | 10 | 0 |
| course-prep-dbms-and-sql-1 | Computer Science | DBMS and SQL · Interview cases 1 | en | Easy | 3 | 4 | 0 |
| course-sql-1-1 | Computer Science | DBMS and SQL · SQLite query lab 1 | en | Easy | 17 | 24 | 0 |
| course-sql-1-2 | Computer Science | DBMS and SQL · SQLite query lab 2 | en | Medium | 16 | 37 | 0 |
| course-sql-1-3 | Computer Science | DBMS and SQL · SQLite query lab 3 | en | Hard | 17 | 51 | 0.25 |
| rules-1-0-en | Computer Science | SQL filters · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-1-0-hi | Computer Science | SQL filters · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-1-0-roman | Computer Science | SQL filters · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-1-1-en | Computer Science | SQL filters · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-1-1-hi | Computer Science | SQL filters · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-1-1-roman | Computer Science | SQL filters · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-1-2-en | Computer Science | SQL filters · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-1-2-hi | Computer Science | SQL filters · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-1-2-roman | Computer Science | SQL filters · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| systems-easy | Computer Science | Computer science · Network models | en | Easy | 10 | 20 | 0 |
| systems-hard | Computer Science | Computer science · Web application reasoning | en | Hard | 10 | 20 | 0 |
| systems-medium | Computer Science | Computer science · Operating systems | en | Medium | 10 | 20 | 0 |
| vocab-data-handling-0 | Computer Science | Working with data | en | Easy | 8 | 8 | 0 |
| applied-ctet | CTET | CTET · Primary classroom cases | en | Medium | 10 | 18 | 0 |
| applied-cuet | CUET | CUET · Data interpretation | en | Medium | 10 | 18 | 0 |
| applied-core-warehouse | Data Science | Data Mining and Warehousing · Applied assessment | en | Medium | 40 | 60 | 0 |
| applied-ds | Data Science | Data Science · Evidence and measurement | en | Medium | 10 | 20 | 0 |
| applied-warehouse | Data Science | Data Mining and Warehousing · Retail analytics | en | Medium | 10 | 20 | 0 |
| rules-3-0-en | Data Science | Record selection · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-3-0-hi | Data Science | Record selection · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-3-0-roman | Data Science | Record selection · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-3-1-en | Data Science | Record selection · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-3-1-hi | Data Science | Record selection · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-3-1-roman | Data Science | Record selection · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-3-2-en | Data Science | Record selection · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-3-2-hi | Data Science | Record selection · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-3-2-roman | Data Science | Record selection · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| applied-verbal | English | English and Verbal Ability · Reading and revision | en | Medium | 10 | 16 | 0 |
| vocab-bilingual-0 | English | हिंदी से अंग्रेज़ी · शब्द अभ्यास · 1 | hi | Easy | 32 | 32 | 0 |
| vocab-bilingual-32 | English | हिंदी से अंग्रेज़ी · शब्द अभ्यास · 2 | hi | Easy | 32 | 32 | 0 |
| vocab-english-0 | English | English vocabulary in context · 1 | en | Easy | 32 | 32 | 0 |
| vocab-english-32 | English | English vocabulary in context · 2 | en | Easy | 24 | 24 | 0 |
| applied-eq | Equations | Equations · Roots and constraints | en | Medium | 10 | 20 | 0 |
| rules-27-0-en | Equations | Binary equations · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-27-0-hi | Equations | Binary equations · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-27-0-roman | Equations | Binary equations · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-27-1-en | Equations | Binary equations · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-27-1-hi | Equations | Binary equations · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-27-1-roman | Equations | Binary equations · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-27-2-en | Equations | Binary equations · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-27-2-hi | Equations | Binary equations · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-27-2-roman | Equations | Binary equations · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| applied-gate | GATE | GATE · Discrete structures | en | Medium | 10 | 25 | 0 |
| rules-18-0-en | GATE | Logic gates · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-18-0-hi | GATE | Logic gates · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-18-0-roman | GATE | Logic gates · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-18-1-en | GATE | Logic gates · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-18-1-hi | GATE | Logic gates · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-18-1-roman | GATE | Logic gates · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-18-2-en | GATE | Logic gates · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-18-2-hi | GATE | Logic gates · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-18-2-roman | GATE | Logic gates · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| applied-gk | General Knowledge | General Knowledge · नागरिक जीवन और भूगोल | hi | Medium | 10 | 16 | 0 |
| applied-core-geo | Geography | Geography · Applied assessment | en | Medium | 40 | 60 | 0 |
| applied-geo | Geography | Geography · Maps and landscapes | en | Medium | 10 | 18 | 0 |
| applied-grammar | Grammar | Grammar · Editorial decisions | en | Medium | 10 | 16 | 0 |
| grammar-easy | Grammar | English grammar · Foundations | en | Easy | 30 | 25 | 0 |
| grammar-hard | Grammar | English grammar · Formal editing | en | Hard | 30 | 25 | 0 |
| grammar-medium | Grammar | English grammar · Usage in context | en | Medium | 30 | 25 | 0 |
| vocab-grammar-0 | Grammar | Parts of speech | en | Easy | 8 | 8 | 0 |
| applied-core-history | History | History · Applied assessment | en | Medium | 40 | 60 | 0 |
| applied-history | History | History · Working with evidence | en | Medium | 10 | 18 | 0 |
| history-en-easy-0 | History | History of international awards · Fields and recipients · English 1 | en | Easy | 29 | 29 | 0 |
| history-en-easy-1 | History | History of international awards · Fields and recipients · English 2 | en | Easy | 29 | 29 | 0 |
| history-en-easy-2 | History | History of international awards · Fields and recipients · English 3 | en | Easy | 30 | 30 | 0 |
| history-en-hard-0 | History | History of international awards · Chronology · English 1 | en | Hard | 25 | 38 | 0 |
| history-en-hard-1 | History | History of international awards · Chronology · English 2 | en | Hard | 25 | 38 | 0 |
| history-en-medium-0 | History | History of international awards · Shared honours and years · English 1 | en | Medium | 25 | 25 | 0 |
| history-en-medium-1 | History | History of international awards · Shared honours and years · English 2 | en | Medium | 25 | 25 | 0 |
| history-en-medium-2 | History | History of international awards · Shared honours and years · English 3 | en | Medium | 25 | 25 | 0 |
| history-hi-easy-0 | History | History of international awards · Fields and recipients · हिंदी 1 | hi | Easy | 26 | 26 | 0 |
| history-hi-easy-1 | History | History of international awards · Fields and recipients · हिंदी 2 | hi | Easy | 27 | 27 | 0 |
| history-hi-easy-2 | History | History of international awards · Fields and recipients · हिंदी 3 | hi | Easy | 27 | 27 | 0 |
| history-hi-hard-0 | History | History of international awards · Chronology · हिंदी 1 | hi | Hard | 25 | 38 | 0 |
| history-hi-hard-1 | History | History of international awards · Chronology · हिंदी 2 | hi | Hard | 25 | 38 | 0 |
| history-hi-medium-0 | History | History of international awards · Shared honours and years · हिंदी 1 | hi | Medium | 35 | 35 | 0 |
| history-hi-medium-1 | History | History of international awards · Shared honours and years · हिंदी 2 | hi | Medium | 35 | 35 | 0 |
| history-roman-easy-0 | History | History of international awards · Fields and recipients · Roman Hindi 1 | roman | Easy | 26 | 26 | 0 |
| history-roman-easy-1 | History | History of international awards · Fields and recipients · Roman Hindi 2 | roman | Easy | 27 | 27 | 0 |
| history-roman-easy-2 | History | History of international awards · Fields and recipients · Roman Hindi 3 | roman | Easy | 27 | 27 | 0 |
| history-roman-hard-0 | History | History of international awards · Chronology · Roman Hindi 1 | roman | Hard | 25 | 38 | 0 |
| history-roman-hard-1 | History | History of international awards · Chronology · Roman Hindi 2 | roman | Hard | 25 | 38 | 0 |
| history-roman-medium-0 | History | History of international awards · Shared honours and years · Roman Hindi 1 | roman | Medium | 35 | 35 | 0 |
| history-roman-medium-1 | History | History of international awards · Shared honours and years · Roman Hindi 2 | roman | Medium | 35 | 35 | 0 |
| applied-linear | Linear equations | Linear equations · Models and consistency | en | Medium | 10 | 18 | 0 |
| linear-en1 | Linear equations | Linear equations · Everyday quantities | en | Easy | 20 | 20 | 0 |
| linear-en2 | Linear equations | Linear models · Rates and comparisons | en | Medium | 20 | 32 | 0 |
| linear-en3 | Linear equations | Linear modelling · Multi-stage constraints | en | Hard | 20 | 50 | 0 |
| linear-hi1 | Linear equations | रैखिक समीकरण · रोज़मर्रा का गणित | hi | Easy | 20 | 20 | 0 |
| linear-hi2 | Linear equations | रैखिक समीकरण · अनुपात और दरें | hi | Medium | 20 | 35 | 0 |
| applied-math | Mathematics | Mathematics · Quantitative foundations | en | Medium | 10 | 22 | 0 |
| applied-rush | Mathematics | Arithmetic sprint · Mental maths | en | Medium | 12 | 12 | 0 |
| course-quant-5-1 | Mathematics | Mathematics · Applied word problems 1 | en | Easy | 30 | 39 | 0 |
| course-quant-5-10 | Mathematics | Mathematics · Applied word problems 10 | en | Medium | 30 | 65 | 0 |
| course-quant-5-11 | Mathematics | Mathematics · Applied word problems 11 | en | Medium | 30 | 65 | 0 |
| course-quant-5-12 | Mathematics | Mathematics · Applied word problems 12 | en | Medium | 30 | 65 | 0 |
| course-quant-5-13 | Mathematics | Mathematics · Applied word problems 13 | en | Medium | 30 | 65 | 0 |
| course-quant-5-14 | Mathematics | Mathematics · Applied word problems 14 | en | Medium | 30 | 65 | 0 |
| course-quant-5-15 | Mathematics | Mathematics · Applied word problems 15 | en | Medium | 30 | 65 | 0 |
| course-quant-5-16 | Mathematics | Mathematics · Applied word problems 16 | en | Hard | 30 | 90 | 0.25 |
| course-quant-5-17 | Mathematics | Mathematics · Applied word problems 17 | en | Hard | 30 | 90 | 0.25 |
| course-quant-5-18 | Mathematics | Mathematics · Applied word problems 18 | en | Hard | 30 | 90 | 0.25 |
| course-quant-5-19 | Mathematics | Mathematics · Applied word problems 19 | en | Hard | 30 | 90 | 0.25 |
| course-quant-5-2 | Mathematics | Mathematics · Applied word problems 2 | en | Easy | 30 | 39 | 0 |
| course-quant-5-20 | Mathematics | Mathematics · Applied word problems 20 | en | Hard | 30 | 90 | 0.25 |
| course-quant-5-3 | Mathematics | Mathematics · Applied word problems 3 | en | Easy | 30 | 39 | 0 |
| course-quant-5-4 | Mathematics | Mathematics · Applied word problems 4 | en | Easy | 30 | 39 | 0 |
| course-quant-5-5 | Mathematics | Mathematics · Applied word problems 5 | en | Easy | 30 | 39 | 0 |
| course-quant-5-6 | Mathematics | Mathematics · Applied word problems 6 | en | Easy | 30 | 39 | 0 |
| course-quant-5-7 | Mathematics | Mathematics · Applied word problems 7 | en | Easy | 30 | 39 | 0 |
| course-quant-5-8 | Mathematics | Mathematics · Applied word problems 8 | en | Easy | 30 | 39 | 0 |
| course-quant-5-9 | Mathematics | Mathematics · Applied word problems 9 | en | Medium | 30 | 65 | 0 |
| vocab-math-terms-0 | Mathematics | Geometry and number vocabulary | en | Easy | 16 | 16 | 0 |
| applied-core-physics | Physics | Physics · Applied assessment | en | Medium | 40 | 60 | 0 |
| applied-physics | Physics | Physics · Mechanics and waves | en | Medium | 10 | 20 | 0 |
| applied-placement | Placement Preparation | Placement preparation · Mixed mock • aptitude, reasoning and computing | en | Medium | 50 | 75 | 0.25 |
| cross-easy-en | Placement Preparation | Placement mock · Data, code and logic · Easy · English | en | Easy | 18 | 60 | 0.25 |
| cross-easy-hi | Placement Preparation | Placement mock · Data, code and logic · Easy · हिंदी | hi | Easy | 18 | 60 | 0.25 |
| cross-easy-roman | Placement Preparation | Placement mock · Data, code and logic · Easy · Roman Hindi | roman | Easy | 18 | 60 | 0.25 |
| cross-hard-en | Placement Preparation | Placement mock · Data, code and logic · Hard · English | en | Hard | 18 | 60 | 0.25 |
| cross-hard-hi | Placement Preparation | Placement mock · Data, code and logic · Hard · हिंदी | hi | Hard | 18 | 60 | 0.25 |
| cross-hard-roman | Placement Preparation | Placement mock · Data, code and logic · Hard · Roman Hindi | roman | Hard | 18 | 60 | 0.25 |
| cross-medium-en | Placement Preparation | Placement mock · Data, code and logic · Medium · English | en | Medium | 18 | 60 | 0.25 |
| cross-medium-hi | Placement Preparation | Placement mock · Data, code and logic · Medium · हिंदी | hi | Medium | 18 | 60 | 0.25 |
| cross-medium-roman | Placement Preparation | Placement mock · Data, code and logic · Medium · Roman Hindi | roman | Medium | 18 | 60 | 0.25 |
| applied-c | Programming | C programming · BCA expressions and storage | en | Medium | 10 | 20 | 0 |
| applied-cpp | Programming | C++ and OOP · Technical interview | en | Medium | 10 | 20 | 0 |
| applied-java | Programming | Java · MCA language semantics | en | Medium | 10 | 20 | 0 |
| applied-python | Programming | Python · Trace lab | en | Medium | 10 | 20 | 0 |
| applied-web | Programming | Web Development · Browser debugging | en | Medium | 10 | 18 | 0 |
| course-algorithm-java-1 | Programming | Java · Algorithm walkthroughs 1 | en | Medium | 8 | 17 | 0 |
| course-algorithm-python-1 | Programming | Python · Algorithm walkthroughs 1 | en | Medium | 16 | 31 | 0 |
| course-algorithm-python-2 | Programming | Python · Algorithm walkthroughs 2 | en | Medium | 16 | 31 | 0 |
| course-algorithm-python-3 | Programming | Python · Algorithm walkthroughs 3 | en | Medium | 17 | 36 | 0 |
| course-algorithm-python-4 | Programming | Python · Algorithm walkthroughs 4 | en | Medium | 16 | 31 | 0 |
| course-algorithm-python-5 | Programming | Python · Algorithm walkthroughs 5 | en | Medium | 16 | 30 | 0 |
| course-js-2-1 | Programming | Web Development · JavaScript interview 1 | en | Medium | 17 | 30 | 0 |
| course-js-2-2 | Programming | Web Development · JavaScript interview 2 | en | Medium | 17 | 34 | 0 |
| course-js-2-3 | Programming | Web Development · JavaScript interview 3 | en | Medium | 17 | 37 | 0 |
| course-js-2-4 | Programming | Web Development · JavaScript interview 4 | en | Medium | 17 | 39 | 0 |
| course-js-2-5 | Programming | Web Development · JavaScript interview 5 | en | Medium | 17 | 36 | 0 |
| course-js-2-6 | Programming | Web Development · JavaScript interview 6 | en | Medium | 17 | 40 | 0 |
| course-native-c-1 | Programming | C programming · Program tracing 1 | en | Easy | 20 | 26 | 0 |
| course-native-c-2 | Programming | C programming · Program tracing 2 | en | Medium | 20 | 40 | 0 |
| course-native-c-3 | Programming | C programming · Program tracing 3 | en | Hard | 20 | 56 | 0.25 |
| course-native-cpp-1 | Programming | C++ and OOP · Program tracing 1 | en | Easy | 20 | 26 | 0 |
| course-native-cpp-2 | Programming | C++ and OOP · Program tracing 2 | en | Medium | 20 | 40 | 0 |
| course-native-cpp-3 | Programming | C++ and OOP · Program tracing 3 | en | Hard | 20 | 56 | 0.25 |
| course-native-java-1 | Programming | Java · Program tracing 1 | en | Easy | 15 | 20 | 0 |
| course-native-java-2 | Programming | Java · Program tracing 2 | en | Easy | 16 | 27 | 0 |
| course-native-java-3 | Programming | Java · Program tracing 3 | en | Medium | 15 | 34 | 0 |
| course-native-java-4 | Programming | Java · Program tracing 4 | en | Hard | 15 | 45 | 0.25 |
| course-prep-python-1 | Programming | Python · Interview cases 1 | en | Medium | 6 | 12 | 0 |
| course-prep-web-development-1 | Programming | Web Development · Interview cases 1 | en | Medium | 18 | 33 | 0 |
| course-prep-web-development-2 | Programming | Web Development · Interview cases 2 | en | Medium | 17 | 33 | 0 |
| course-trace-2-1 | Programming | Python · Python algorithm walkthroughs 1 | en | Medium | 16 | 36 | 0 |
| course-trace-2-2 | Programming | Python · Python algorithm walkthroughs 2 | en | Easy | 16 | 26 | 0 |
| course-trace-2-3 | Programming | Python · Python algorithm walkthroughs 3 | en | Medium | 16 | 31 | 0 |
| course-trace-2-4 | Programming | Python · Python algorithm walkthroughs 4 | en | Medium | 16 | 36 | 0 |
| rules-2-0-en | Programming | JavaScript bitwise operators · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-2-0-hi | Programming | JavaScript bitwise operators · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-2-0-roman | Programming | JavaScript bitwise operators · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-2-1-en | Programming | JavaScript bitwise operators · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-2-1-hi | Programming | JavaScript bitwise operators · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-2-1-roman | Programming | JavaScript bitwise operators · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-2-2-en | Programming | JavaScript bitwise operators · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-2-2-hi | Programming | JavaScript bitwise operators · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-2-2-roman | Programming | JavaScript bitwise operators · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| vocab-control-flow-0 | Programming | Programming vocabulary | en | Easy | 8 | 8 | 0 |
| applied-rail | Railway | Railway · Timetables and movement | en | Medium | 10 | 20 | 0 |
| applied-core-reason | Reasoning | Logical Reasoning · Applied assessment | en | Medium | 30 | 45 | 0 |
| applied-reason | Reasoning | Logical Reasoning · तर्क अभ्यास | hi | Medium | 10 | 18 | 0 |
| rules-11-0-en | Reasoning | Logical constraints · Easy · English | en | Easy | 10 | 20 | 0 |
| rules-11-0-hi | Reasoning | Logical constraints · Easy · हिन्दी | hi | Easy | 10 | 20 | 0 |
| rules-11-0-roman | Reasoning | Logical constraints · Easy · Roman Hindi | roman | Easy | 10 | 20 | 0 |
| rules-11-1-en | Reasoning | Logical constraints · Medium · English | en | Medium | 10 | 35 | 0 |
| rules-11-1-hi | Reasoning | Logical constraints · Medium · हिन्दी | hi | Medium | 10 | 35 | 0 |
| rules-11-1-roman | Reasoning | Logical constraints · Medium · Roman Hindi | roman | Medium | 10 | 35 | 0 |
| rules-11-2-en | Reasoning | Logical constraints · Hard · English | en | Hard | 10 | 45 | 0.25 |
| rules-11-2-hi | Reasoning | Logical constraints · Hard · हिन्दी | hi | Hard | 10 | 45 | 0.25 |
| rules-11-2-roman | Reasoning | Logical constraints · Hard · Roman Hindi | roman | Hard | 10 | 45 | 0.25 |
| applied-science | Science | General Science · Roz ke prayog | roman | Medium | 10 | 20 | 0 |
| applied-truth | Science | Scientific reasoning · True or false | en | Medium | 12 | 12 | 0 |
| applied-ssc | SSC | SSC · Competitive reasoning | en | Medium | 10 | 16 | 0 |
| aptitude-easy | SSC | SSC aptitude · Working with quantities | en | Easy | 10 | 20 | 0.25 |
| aptitude-hard | SSC | SSC aptitude · Multi-step reasoning | en | Hard | 10 | 20 | 0.25 |
| aptitude-medium | SSC | SSC aptitude · Applied arithmetic | en | Medium | 10 | 20 | 0.25 |
| applied-stats | Statistics | Statistics · Inference and sampling | en | Medium | 10 | 20 | 0 |
| dice-0 | Statistics | Counting outcomes · Joint events | en | Medium | 20 | 35 | 0 |
| dice-1 | Statistics | Counting outcomes · One event | en | Easy | 20 | 25 | 0 |
| dice-2 | Statistics | Counting outcomes · Conditioning | en | Hard | 20 | 45 | 0 |
| spaces | Statistics | Finite sample spaces under constraints | en | Hard | 10 | 30 | 0 |
| summaries | Statistics | Reconstructing data and counting outcomes | en | Medium | 10 | 18 | 0 |
| summary-hi | Statistics | आँकड़ों की पहली जाँच | hi | Easy | 10 | 12 | 0 |
| applied-stet | STET | STET · Secondary assessment design | en | Medium | 10 | 18 | 0 |
| applied-civic | UPSC | UPSC · Evidence and public programmes | en | Medium | 10 | 18 | 0 |
| wn-actions-and-activities-easy-1 | Vocabulary and Terminology | Vocabulary · Actions and activities · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-actions-and-activities-easy-2 | Vocabulary and Terminology | Vocabulary · Actions and activities · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-actions-and-activities-easy-3 | Vocabulary and Terminology | Vocabulary · Actions and activities · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-actions-and-activities-easy-4 | Vocabulary and Terminology | Vocabulary · Actions and activities · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-actions-and-activities-easy-5 | Vocabulary and Terminology | Vocabulary · Actions and activities · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-actions-and-activities-easy-6 | Vocabulary and Terminology | Vocabulary · Actions and activities · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-actions-and-activities-hard-1 | Vocabulary and Terminology | Vocabulary · Actions and activities · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-actions-and-activities-hard-2 | Vocabulary and Terminology | Vocabulary · Actions and activities · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-actions-and-activities-hard-3 | Vocabulary and Terminology | Vocabulary · Actions and activities · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-actions-and-activities-hard-4 | Vocabulary and Terminology | Vocabulary · Actions and activities · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-actions-and-activities-medium-1 | Vocabulary and Terminology | Vocabulary · Actions and activities · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-actions-and-activities-medium-2 | Vocabulary and Terminology | Vocabulary · Actions and activities · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-actions-and-activities-medium-3 | Vocabulary and Terminology | Vocabulary · Actions and activities · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-actions-and-activities-medium-4 | Vocabulary and Terminology | Vocabulary · Actions and activities · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-actions-and-activities-medium-5 | Vocabulary and Terminology | Vocabulary · Actions and activities · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-actions-and-activities-medium-6 | Vocabulary and Terminology | Vocabulary · Actions and activities · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-algebra-vocabulary-medium-1 | Vocabulary and Terminology | Vocabulary · Algebra vocabulary · Definitions in context | en | Medium | 11 | 11 | 0 |
| wn-architecture-and-design-easy-1 | Vocabulary and Terminology | Vocabulary · Architecture and design · Recognition 1 | en | Easy | 38 | 29 | 0 |
| wn-architecture-and-design-easy-2 | Vocabulary and Terminology | Vocabulary · Architecture and design · Recognition 2 | en | Easy | 37 | 28 | 0 |
| wn-architecture-and-design-easy-3 | Vocabulary and Terminology | Vocabulary · Architecture and design · Recognition 3 | en | Easy | 37 | 28 | 0 |
| wn-architecture-and-design-hard-1 | Vocabulary and Terminology | Vocabulary · Architecture and design · Three-way distinctions 1 | en | Hard | 35 | 62 | 0.25 |
| wn-architecture-and-design-hard-2 | Vocabulary and Terminology | Vocabulary · Architecture and design · Three-way distinctions 2 | en | Hard | 35 | 62 | 0.25 |
| wn-architecture-and-design-medium-1 | Vocabulary and Terminology | Vocabulary · Architecture and design · Definitions in context 1 | en | Medium | 33 | 33 | 0 |
| wn-architecture-and-design-medium-2 | Vocabulary and Terminology | Vocabulary · Architecture and design · Definitions in context 2 | en | Medium | 33 | 33 | 0 |
| wn-architecture-and-design-medium-3 | Vocabulary and Terminology | Vocabulary · Architecture and design · Definitions in context 3 | en | Medium | 33 | 33 | 0 |
| wn-chemistry-and-matter-easy-1 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-chemistry-and-matter-easy-2 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-chemistry-and-matter-easy-3 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-chemistry-and-matter-easy-4 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-chemistry-and-matter-easy-5 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-chemistry-and-matter-easy-6 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-chemistry-and-matter-hard-1 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-chemistry-and-matter-hard-2 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-chemistry-and-matter-hard-3 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-chemistry-and-matter-hard-4 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-chemistry-and-matter-medium-1 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-chemistry-and-matter-medium-2 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-chemistry-and-matter-medium-3 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-chemistry-and-matter-medium-4 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-chemistry-and-matter-medium-5 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-chemistry-and-matter-medium-6 | Vocabulary and Terminology | Vocabulary · Chemistry and matter · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-civics-and-public-institutions-easy-1 | Vocabulary and Terminology | Vocabulary · Civics and public institutions · Recognition | en | Easy | 28 | 21 | 0 |
| wn-civics-and-public-institutions-hard-1 | Vocabulary and Terminology | Vocabulary · Civics and public institutions · Three-way distinctions | en | Hard | 18 | 32 | 0.25 |
| wn-civics-and-public-institutions-medium-1 | Vocabulary and Terminology | Vocabulary · Civics and public institutions · Definitions in context | en | Medium | 25 | 25 | 0 |
| wn-computing-easy-1 | Vocabulary and Terminology | Vocabulary · Computing · Recognition | en | Easy | 15 | 12 | 0 |
| wn-computing-hard-1 | Vocabulary and Terminology | Vocabulary · Computing · Three-way distinctions | en | Hard | 9 | 16 | 0.25 |
| wn-computing-medium-1 | Vocabulary and Terminology | Vocabulary · Computing · Definitions in context | en | Medium | 13 | 13 | 0 |
| wn-concepts-and-reasoning-easy-1 | Vocabulary and Terminology | Vocabulary · Concepts and reasoning · Recognition 1 | en | Easy | 33 | 25 | 0 |
| wn-concepts-and-reasoning-easy-2 | Vocabulary and Terminology | Vocabulary · Concepts and reasoning · Recognition 2 | en | Easy | 32 | 24 | 0 |
| wn-concepts-and-reasoning-hard-1 | Vocabulary and Terminology | Vocabulary · Concepts and reasoning · Three-way distinctions 1 | en | Hard | 21 | 37 | 0.25 |
| wn-concepts-and-reasoning-hard-2 | Vocabulary and Terminology | Vocabulary · Concepts and reasoning · Three-way distinctions 2 | en | Hard | 20 | 35 | 0.25 |
| wn-concepts-and-reasoning-medium-1 | Vocabulary and Terminology | Vocabulary · Concepts and reasoning · Definitions in context 1 | en | Medium | 29 | 29 | 0 |
| wn-concepts-and-reasoning-medium-2 | Vocabulary and Terminology | Vocabulary · Concepts and reasoning · Definitions in context 2 | en | Medium | 28 | 28 | 0 |
| wn-engineering-and-instruments-easy-1 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-engineering-and-instruments-easy-2 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-engineering-and-instruments-easy-3 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-engineering-and-instruments-easy-4 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-engineering-and-instruments-easy-5 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-engineering-and-instruments-easy-6 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-engineering-and-instruments-hard-1 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-engineering-and-instruments-hard-2 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-engineering-and-instruments-hard-3 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-engineering-and-instruments-hard-4 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-engineering-and-instruments-medium-1 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-engineering-and-instruments-medium-2 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-engineering-and-instruments-medium-3 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-engineering-and-instruments-medium-4 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-engineering-and-instruments-medium-5 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-engineering-and-instruments-medium-6 | Vocabulary and Terminology | Vocabulary · Engineering and instruments · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-finance-and-commerce-easy-1 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Recognition 1 | en | Easy | 37 | 28 | 0 |
| wn-finance-and-commerce-easy-2 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Recognition 2 | en | Easy | 37 | 28 | 0 |
| wn-finance-and-commerce-easy-3 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Recognition 3 | en | Easy | 37 | 28 | 0 |
| wn-finance-and-commerce-easy-4 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Recognition 4 | en | Easy | 37 | 28 | 0 |
| wn-finance-and-commerce-easy-5 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Recognition 5 | en | Easy | 36 | 27 | 0 |
| wn-finance-and-commerce-hard-1 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Three-way distinctions 1 | en | Hard | 39 | 69 | 0.25 |
| wn-finance-and-commerce-hard-2 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-finance-and-commerce-hard-3 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Three-way distinctions 3 | en | Hard | 38 | 67 | 0.25 |
| wn-finance-and-commerce-medium-1 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Definitions in context 1 | en | Medium | 40 | 40 | 0 |
| wn-finance-and-commerce-medium-2 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Definitions in context 2 | en | Medium | 40 | 40 | 0 |
| wn-finance-and-commerce-medium-3 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Definitions in context 3 | en | Medium | 40 | 40 | 0 |
| wn-finance-and-commerce-medium-4 | Vocabulary and Terminology | Vocabulary · Finance and commerce · Definitions in context 4 | en | Medium | 40 | 40 | 0 |
| wn-food-and-agriculture-easy-1 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Recognition 1 | en | Easy | 37 | 28 | 0 |
| wn-food-and-agriculture-easy-2 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Recognition 2 | en | Easy | 37 | 28 | 0 |
| wn-food-and-agriculture-easy-3 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Recognition 3 | en | Easy | 37 | 28 | 0 |
| wn-food-and-agriculture-easy-4 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Recognition 4 | en | Easy | 37 | 28 | 0 |
| wn-food-and-agriculture-easy-5 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Recognition 5 | en | Easy | 36 | 27 | 0 |
| wn-food-and-agriculture-hard-1 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Three-way distinctions 1 | en | Hard | 39 | 69 | 0.25 |
| wn-food-and-agriculture-hard-2 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-food-and-agriculture-hard-3 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Three-way distinctions 3 | en | Hard | 38 | 67 | 0.25 |
| wn-food-and-agriculture-medium-1 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Definitions in context 1 | en | Medium | 33 | 33 | 0 |
| wn-food-and-agriculture-medium-2 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Definitions in context 2 | en | Medium | 33 | 33 | 0 |
| wn-food-and-agriculture-medium-3 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Definitions in context 3 | en | Medium | 32 | 32 | 0 |
| wn-food-and-agriculture-medium-4 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Definitions in context 4 | en | Medium | 32 | 32 | 0 |
| wn-food-and-agriculture-medium-5 | Vocabulary and Terminology | Vocabulary · Food and agriculture · Definitions in context 5 | en | Medium | 32 | 32 | 0 |
| wn-games-and-sport-easy-1 | Vocabulary and Terminology | Vocabulary · Games and sport · Recognition 1 | en | Easy | 37 | 28 | 0 |
| wn-games-and-sport-easy-2 | Vocabulary and Terminology | Vocabulary · Games and sport · Recognition 2 | en | Easy | 36 | 27 | 0 |
| wn-games-and-sport-easy-3 | Vocabulary and Terminology | Vocabulary · Games and sport · Recognition 3 | en | Easy | 36 | 27 | 0 |
| wn-games-and-sport-hard-1 | Vocabulary and Terminology | Vocabulary · Games and sport · Three-way distinctions 1 | en | Hard | 34 | 60 | 0.25 |
| wn-games-and-sport-hard-2 | Vocabulary and Terminology | Vocabulary · Games and sport · Three-way distinctions 2 | en | Hard | 34 | 60 | 0.25 |
| wn-games-and-sport-medium-1 | Vocabulary and Terminology | Vocabulary · Games and sport · Definitions in context 1 | en | Medium | 32 | 32 | 0 |
| wn-games-and-sport-medium-2 | Vocabulary and Terminology | Vocabulary · Games and sport · Definitions in context 2 | en | Medium | 32 | 32 | 0 |
| wn-games-and-sport-medium-3 | Vocabulary and Terminology | Vocabulary · Games and sport · Definitions in context 3 | en | Medium | 31 | 31 | 0 |
| wn-grammar-and-syntax-medium-1 | Vocabulary and Terminology | Vocabulary · Grammar and syntax · Definitions in context | en | Medium | 14 | 14 | 0 |
| wn-historical-periods-and-events-medium-1 | Vocabulary and Terminology | Vocabulary · Historical periods and events · Definitions in context | en | Medium | 17 | 17 | 0 |
| wn-human-anatomy-easy-1 | Vocabulary and Terminology | Vocabulary · Human anatomy · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-human-anatomy-easy-2 | Vocabulary and Terminology | Vocabulary · Human anatomy · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-human-anatomy-easy-3 | Vocabulary and Terminology | Vocabulary · Human anatomy · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-human-anatomy-easy-4 | Vocabulary and Terminology | Vocabulary · Human anatomy · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-human-anatomy-easy-5 | Vocabulary and Terminology | Vocabulary · Human anatomy · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-human-anatomy-easy-6 | Vocabulary and Terminology | Vocabulary · Human anatomy · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-human-anatomy-hard-1 | Vocabulary and Terminology | Vocabulary · Human anatomy · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-human-anatomy-hard-2 | Vocabulary and Terminology | Vocabulary · Human anatomy · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-human-anatomy-hard-3 | Vocabulary and Terminology | Vocabulary · Human anatomy · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-human-anatomy-hard-4 | Vocabulary and Terminology | Vocabulary · Human anatomy · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-human-anatomy-medium-1 | Vocabulary and Terminology | Vocabulary · Human anatomy · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-human-anatomy-medium-2 | Vocabulary and Terminology | Vocabulary · Human anatomy · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-human-anatomy-medium-3 | Vocabulary and Terminology | Vocabulary · Human anatomy · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-human-anatomy-medium-4 | Vocabulary and Terminology | Vocabulary · Human anatomy · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-human-anatomy-medium-5 | Vocabulary and Terminology | Vocabulary · Human anatomy · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-human-anatomy-medium-6 | Vocabulary and Terminology | Vocabulary · Human anatomy · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-humanities-and-scholarship-easy-1 | Vocabulary and Terminology | Vocabulary · Humanities and scholarship · Recognition 1 | en | Easy | 33 | 25 | 0 |
| wn-humanities-and-scholarship-easy-2 | Vocabulary and Terminology | Vocabulary · Humanities and scholarship · Recognition 2 | en | Easy | 32 | 24 | 0 |
| wn-humanities-and-scholarship-hard-1 | Vocabulary and Terminology | Vocabulary · Humanities and scholarship · Three-way distinctions | en | Hard | 40 | 70 | 0.25 |
| wn-humanities-and-scholarship-medium-1 | Vocabulary and Terminology | Vocabulary · Humanities and scholarship · Definitions in context 1 | en | Medium | 29 | 29 | 0 |
| wn-humanities-and-scholarship-medium-2 | Vocabulary and Terminology | Vocabulary · Humanities and scholarship · Definitions in context 2 | en | Medium | 28 | 28 | 0 |
| wn-information-management-easy-1 | Vocabulary and Terminology | Vocabulary · Information management · Recognition 1 | en | Easy | 30 | 23 | 0 |
| wn-information-management-easy-2 | Vocabulary and Terminology | Vocabulary · Information management · Recognition 2 | en | Easy | 30 | 23 | 0 |
| wn-information-management-hard-1 | Vocabulary and Terminology | Vocabulary · Information management · Three-way distinctions | en | Hard | 38 | 67 | 0.25 |
| wn-information-management-medium-1 | Vocabulary and Terminology | Vocabulary · Information management · Definitions in context 1 | en | Medium | 27 | 27 | 0 |
| wn-information-management-medium-2 | Vocabulary and Terminology | Vocabulary · Information management · Definitions in context 2 | en | Medium | 26 | 26 | 0 |
| wn-language-studies-easy-1 | Vocabulary and Terminology | Vocabulary · Language studies · Recognition 1 | en | Easy | 37 | 28 | 0 |
| wn-language-studies-easy-2 | Vocabulary and Terminology | Vocabulary · Language studies · Recognition 2 | en | Easy | 37 | 28 | 0 |
| wn-language-studies-easy-3 | Vocabulary and Terminology | Vocabulary · Language studies · Recognition 3 | en | Easy | 36 | 27 | 0 |
| wn-language-studies-hard-1 | Vocabulary and Terminology | Vocabulary · Language studies · Three-way distinctions 1 | en | Hard | 34 | 60 | 0.25 |
| wn-language-studies-hard-2 | Vocabulary and Terminology | Vocabulary · Language studies · Three-way distinctions 2 | en | Hard | 34 | 60 | 0.25 |
| wn-language-studies-medium-1 | Vocabulary and Terminology | Vocabulary · Language studies · Definitions in context 1 | en | Medium | 32 | 32 | 0 |
| wn-language-studies-medium-2 | Vocabulary and Terminology | Vocabulary · Language studies · Definitions in context 2 | en | Medium | 32 | 32 | 0 |
| wn-language-studies-medium-3 | Vocabulary and Terminology | Vocabulary · Language studies · Definitions in context 3 | en | Medium | 32 | 32 | 0 |
| wn-living-systems-easy-1 | Vocabulary and Terminology | Vocabulary · Living systems · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-living-systems-easy-2 | Vocabulary and Terminology | Vocabulary · Living systems · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-living-systems-easy-3 | Vocabulary and Terminology | Vocabulary · Living systems · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-living-systems-easy-4 | Vocabulary and Terminology | Vocabulary · Living systems · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-living-systems-easy-5 | Vocabulary and Terminology | Vocabulary · Living systems · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-living-systems-easy-6 | Vocabulary and Terminology | Vocabulary · Living systems · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-living-systems-hard-1 | Vocabulary and Terminology | Vocabulary · Living systems · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-living-systems-hard-2 | Vocabulary and Terminology | Vocabulary · Living systems · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-living-systems-hard-3 | Vocabulary and Terminology | Vocabulary · Living systems · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-living-systems-hard-4 | Vocabulary and Terminology | Vocabulary · Living systems · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-living-systems-medium-1 | Vocabulary and Terminology | Vocabulary · Living systems · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-living-systems-medium-2 | Vocabulary and Terminology | Vocabulary · Living systems · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-living-systems-medium-3 | Vocabulary and Terminology | Vocabulary · Living systems · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-living-systems-medium-4 | Vocabulary and Terminology | Vocabulary · Living systems · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-living-systems-medium-5 | Vocabulary and Terminology | Vocabulary · Living systems · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-living-systems-medium-6 | Vocabulary and Terminology | Vocabulary · Living systems · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-mathematical-ideas-easy-1 | Vocabulary and Terminology | Vocabulary · Mathematical ideas · Recognition 1 | en | Easy | 32 | 24 | 0 |
| wn-mathematical-ideas-easy-2 | Vocabulary and Terminology | Vocabulary · Mathematical ideas · Recognition 2 | en | Easy | 32 | 24 | 0 |
| wn-mathematical-ideas-hard-1 | Vocabulary and Terminology | Vocabulary · Mathematical ideas · Three-way distinctions | en | Hard | 40 | 70 | 0.25 |
| wn-mathematical-ideas-medium-1 | Vocabulary and Terminology | Vocabulary · Mathematical ideas · Definitions in context 1 | en | Medium | 28 | 28 | 0 |
| wn-mathematical-ideas-medium-2 | Vocabulary and Terminology | Vocabulary · Mathematical ideas · Definitions in context 2 | en | Medium | 28 | 28 | 0 |
| wn-measurements-and-units-easy-1 | Vocabulary and Terminology | Vocabulary · Measurements and units · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-measurements-and-units-easy-2 | Vocabulary and Terminology | Vocabulary · Measurements and units · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-measurements-and-units-easy-3 | Vocabulary and Terminology | Vocabulary · Measurements and units · Recognition 3 | en | Easy | 39 | 30 | 0 |
| wn-measurements-and-units-easy-4 | Vocabulary and Terminology | Vocabulary · Measurements and units · Recognition 4 | en | Easy | 39 | 30 | 0 |
| wn-measurements-and-units-hard-1 | Vocabulary and Terminology | Vocabulary · Measurements and units · Three-way distinctions 1 | en | Hard | 33 | 58 | 0.25 |
| wn-measurements-and-units-hard-2 | Vocabulary and Terminology | Vocabulary · Measurements and units · Three-way distinctions 2 | en | Hard | 33 | 58 | 0.25 |
| wn-measurements-and-units-hard-3 | Vocabulary and Terminology | Vocabulary · Measurements and units · Three-way distinctions 3 | en | Hard | 32 | 56 | 0.25 |
| wn-measurements-and-units-medium-1 | Vocabulary and Terminology | Vocabulary · Measurements and units · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-measurements-and-units-medium-2 | Vocabulary and Terminology | Vocabulary · Measurements and units · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-measurements-and-units-medium-3 | Vocabulary and Terminology | Vocabulary · Measurements and units · Definitions in context 3 | en | Medium | 34 | 34 | 0 |
| wn-measurements-and-units-medium-4 | Vocabulary and Terminology | Vocabulary · Measurements and units · Definitions in context 4 | en | Medium | 34 | 34 | 0 |
| wn-music-and-the-arts-easy-1 | Vocabulary and Terminology | Vocabulary · Music and the arts · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-music-and-the-arts-easy-2 | Vocabulary and Terminology | Vocabulary · Music and the arts · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-music-and-the-arts-easy-3 | Vocabulary and Terminology | Vocabulary · Music and the arts · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-music-and-the-arts-easy-4 | Vocabulary and Terminology | Vocabulary · Music and the arts · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-music-and-the-arts-hard-1 | Vocabulary and Terminology | Vocabulary · Music and the arts · Three-way distinctions 1 | en | Hard | 34 | 60 | 0.25 |
| wn-music-and-the-arts-hard-2 | Vocabulary and Terminology | Vocabulary · Music and the arts · Three-way distinctions 2 | en | Hard | 33 | 58 | 0.25 |
| wn-music-and-the-arts-hard-3 | Vocabulary and Terminology | Vocabulary · Music and the arts · Three-way distinctions 3 | en | Hard | 33 | 58 | 0.25 |
| wn-music-and-the-arts-medium-1 | Vocabulary and Terminology | Vocabulary · Music and the arts · Definitions in context 1 | en | Medium | 36 | 36 | 0 |
| wn-music-and-the-arts-medium-2 | Vocabulary and Terminology | Vocabulary · Music and the arts · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-music-and-the-arts-medium-3 | Vocabulary and Terminology | Vocabulary · Music and the arts · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-music-and-the-arts-medium-4 | Vocabulary and Terminology | Vocabulary · Music and the arts · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-objects-and-structures-easy-1 | Vocabulary and Terminology | Vocabulary · Objects and structures · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-objects-and-structures-easy-2 | Vocabulary and Terminology | Vocabulary · Objects and structures · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-objects-and-structures-easy-3 | Vocabulary and Terminology | Vocabulary · Objects and structures · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-objects-and-structures-easy-4 | Vocabulary and Terminology | Vocabulary · Objects and structures · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-objects-and-structures-easy-5 | Vocabulary and Terminology | Vocabulary · Objects and structures · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-objects-and-structures-easy-6 | Vocabulary and Terminology | Vocabulary · Objects and structures · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-objects-and-structures-hard-1 | Vocabulary and Terminology | Vocabulary · Objects and structures · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-objects-and-structures-hard-2 | Vocabulary and Terminology | Vocabulary · Objects and structures · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-objects-and-structures-hard-3 | Vocabulary and Terminology | Vocabulary · Objects and structures · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-objects-and-structures-hard-4 | Vocabulary and Terminology | Vocabulary · Objects and structures · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-objects-and-structures-medium-1 | Vocabulary and Terminology | Vocabulary · Objects and structures · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-objects-and-structures-medium-2 | Vocabulary and Terminology | Vocabulary · Objects and structures · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-objects-and-structures-medium-3 | Vocabulary and Terminology | Vocabulary · Objects and structures · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-objects-and-structures-medium-4 | Vocabulary and Terminology | Vocabulary · Objects and structures · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-objects-and-structures-medium-5 | Vocabulary and Terminology | Vocabulary · Objects and structures · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-objects-and-structures-medium-6 | Vocabulary and Terminology | Vocabulary · Objects and structures · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-people-and-environment-easy-1 | Vocabulary and Terminology | Vocabulary · People and environment · Recognition 1 | en | Easy | 35 | 27 | 0 |
| wn-people-and-environment-easy-2 | Vocabulary and Terminology | Vocabulary · People and environment · Recognition 2 | en | Easy | 35 | 27 | 0 |
| wn-people-and-environment-easy-3 | Vocabulary and Terminology | Vocabulary · People and environment · Recognition 3 | en | Easy | 35 | 27 | 0 |
| wn-people-and-environment-easy-4 | Vocabulary and Terminology | Vocabulary · People and environment · Recognition 4 | en | Easy | 34 | 26 | 0 |
| wn-people-and-environment-easy-5 | Vocabulary and Terminology | Vocabulary · People and environment · Recognition 5 | en | Easy | 34 | 26 | 0 |
| wn-people-and-environment-easy-6 | Vocabulary and Terminology | Vocabulary · People and environment · Recognition 6 | en | Easy | 34 | 26 | 0 |
| wn-people-and-environment-hard-1 | Vocabulary and Terminology | Vocabulary · People and environment · Three-way distinctions 1 | en | Hard | 33 | 58 | 0.25 |
| wn-people-and-environment-hard-2 | Vocabulary and Terminology | Vocabulary · People and environment · Three-way distinctions 2 | en | Hard | 32 | 56 | 0.25 |
| wn-people-and-environment-hard-3 | Vocabulary and Terminology | Vocabulary · People and environment · Three-way distinctions 3 | en | Hard | 32 | 56 | 0.25 |
| wn-people-and-environment-hard-4 | Vocabulary and Terminology | Vocabulary · People and environment · Three-way distinctions 4 | en | Hard | 32 | 56 | 0.25 |
| wn-people-and-environment-medium-1 | Vocabulary and Terminology | Vocabulary · People and environment · Definitions in context 1 | en | Medium | 37 | 37 | 0 |
| wn-people-and-environment-medium-2 | Vocabulary and Terminology | Vocabulary · People and environment · Definitions in context 2 | en | Medium | 37 | 37 | 0 |
| wn-people-and-environment-medium-3 | Vocabulary and Terminology | Vocabulary · People and environment · Definitions in context 3 | en | Medium | 36 | 36 | 0 |
| wn-people-and-environment-medium-4 | Vocabulary and Terminology | Vocabulary · People and environment · Definitions in context 4 | en | Medium | 36 | 36 | 0 |
| wn-people-and-environment-medium-5 | Vocabulary and Terminology | Vocabulary · People and environment · Definitions in context 5 | en | Medium | 36 | 36 | 0 |
| wn-physical-geography-easy-1 | Vocabulary and Terminology | Vocabulary · Physical geography · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-physical-geography-easy-2 | Vocabulary and Terminology | Vocabulary · Physical geography · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-physical-geography-easy-3 | Vocabulary and Terminology | Vocabulary · Physical geography · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-physical-geography-easy-4 | Vocabulary and Terminology | Vocabulary · Physical geography · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-physical-geography-easy-5 | Vocabulary and Terminology | Vocabulary · Physical geography · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-physical-geography-easy-6 | Vocabulary and Terminology | Vocabulary · Physical geography · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-physical-geography-hard-1 | Vocabulary and Terminology | Vocabulary · Physical geography · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-physical-geography-hard-2 | Vocabulary and Terminology | Vocabulary · Physical geography · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-physical-geography-hard-3 | Vocabulary and Terminology | Vocabulary · Physical geography · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-physical-geography-hard-4 | Vocabulary and Terminology | Vocabulary · Physical geography · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-physical-geography-medium-1 | Vocabulary and Terminology | Vocabulary · Physical geography · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-physical-geography-medium-2 | Vocabulary and Terminology | Vocabulary · Physical geography · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-physical-geography-medium-3 | Vocabulary and Terminology | Vocabulary · Physical geography · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-physical-geography-medium-4 | Vocabulary and Terminology | Vocabulary · Physical geography · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-physical-geography-medium-5 | Vocabulary and Terminology | Vocabulary · Physical geography · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-physical-geography-medium-6 | Vocabulary and Terminology | Vocabulary · Physical geography · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-physics-easy-1 | Vocabulary and Terminology | Vocabulary · Physics · Recognition 1 | en | Easy | 37 | 28 | 0 |
| wn-physics-easy-2 | Vocabulary and Terminology | Vocabulary · Physics · Recognition 2 | en | Easy | 37 | 28 | 0 |
| wn-physics-easy-3 | Vocabulary and Terminology | Vocabulary · Physics · Recognition 3 | en | Easy | 37 | 28 | 0 |
| wn-physics-easy-4 | Vocabulary and Terminology | Vocabulary · Physics · Recognition 4 | en | Easy | 37 | 28 | 0 |
| wn-physics-hard-1 | Vocabulary and Terminology | Vocabulary · Physics · Three-way distinctions 1 | en | Hard | 31 | 55 | 0.25 |
| wn-physics-hard-2 | Vocabulary and Terminology | Vocabulary · Physics · Three-way distinctions 2 | en | Hard | 31 | 55 | 0.25 |
| wn-physics-hard-3 | Vocabulary and Terminology | Vocabulary · Physics · Three-way distinctions 3 | en | Hard | 30 | 53 | 0.25 |
| wn-physics-medium-1 | Vocabulary and Terminology | Vocabulary · Physics · Definitions in context 1 | en | Medium | 33 | 33 | 0 |
| wn-physics-medium-2 | Vocabulary and Terminology | Vocabulary · Physics · Definitions in context 2 | en | Medium | 32 | 32 | 0 |
| wn-physics-medium-3 | Vocabulary and Terminology | Vocabulary · Physics · Definitions in context 3 | en | Medium | 32 | 32 | 0 |
| wn-physics-medium-4 | Vocabulary and Terminology | Vocabulary · Physics · Definitions in context 4 | en | Medium | 32 | 32 | 0 |
| wn-places-and-regions-easy-1 | Vocabulary and Terminology | Vocabulary · Places and regions · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-places-and-regions-easy-2 | Vocabulary and Terminology | Vocabulary · Places and regions · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-places-and-regions-easy-3 | Vocabulary and Terminology | Vocabulary · Places and regions · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-places-and-regions-easy-4 | Vocabulary and Terminology | Vocabulary · Places and regions · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-places-and-regions-easy-5 | Vocabulary and Terminology | Vocabulary · Places and regions · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-places-and-regions-easy-6 | Vocabulary and Terminology | Vocabulary · Places and regions · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-places-and-regions-hard-1 | Vocabulary and Terminology | Vocabulary · Places and regions · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-places-and-regions-hard-2 | Vocabulary and Terminology | Vocabulary · Places and regions · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-places-and-regions-hard-3 | Vocabulary and Terminology | Vocabulary · Places and regions · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-places-and-regions-hard-4 | Vocabulary and Terminology | Vocabulary · Places and regions · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-places-and-regions-medium-1 | Vocabulary and Terminology | Vocabulary · Places and regions · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-places-and-regions-medium-2 | Vocabulary and Terminology | Vocabulary · Places and regions · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-places-and-regions-medium-3 | Vocabulary and Terminology | Vocabulary · Places and regions · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-places-and-regions-medium-4 | Vocabulary and Terminology | Vocabulary · Places and regions · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-places-and-regions-medium-5 | Vocabulary and Terminology | Vocabulary · Places and regions · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-places-and-regions-medium-6 | Vocabulary and Terminology | Vocabulary · Places and regions · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-programming-concepts-easy-1 | Vocabulary and Terminology | Vocabulary · Programming concepts · Recognition 1 | en | Easy | 22 | 17 | 0 |
| wn-programming-concepts-easy-2 | Vocabulary and Terminology | Vocabulary · Programming concepts · Recognition 2 | en | Easy | 22 | 17 | 0 |
| wn-programming-concepts-hard-1 | Vocabulary and Terminology | Vocabulary · Programming concepts · Three-way distinctions | en | Hard | 27 | 48 | 0.25 |
| wn-programming-concepts-medium-1 | Vocabulary and Terminology | Vocabulary · Programming concepts · Definitions in context | en | Medium | 38 | 38 | 0 |
| wn-qualities-and-relationships-easy-1 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-qualities-and-relationships-easy-2 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-qualities-and-relationships-easy-3 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-qualities-and-relationships-easy-4 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-qualities-and-relationships-easy-5 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-qualities-and-relationships-easy-6 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-qualities-and-relationships-hard-1 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-qualities-and-relationships-hard-2 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-qualities-and-relationships-hard-3 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-qualities-and-relationships-hard-4 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-qualities-and-relationships-medium-1 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-qualities-and-relationships-medium-2 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-qualities-and-relationships-medium-3 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-qualities-and-relationships-medium-4 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-qualities-and-relationships-medium-5 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-qualities-and-relationships-medium-6 | Vocabulary and Terminology | Vocabulary · Qualities and relationships · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-statistical-concepts-medium-1 | Vocabulary and Terminology | Vocabulary · Statistical concepts · Definitions in context | en | Medium | 14 | 14 | 0 |
| wn-teaching-and-learning-easy-1 | Vocabulary and Terminology | Vocabulary · Teaching and learning · Recognition 1 | en | Easy | 27 | 21 | 0 |
| wn-teaching-and-learning-easy-2 | Vocabulary and Terminology | Vocabulary · Teaching and learning · Recognition 2 | en | Easy | 26 | 20 | 0 |
| wn-teaching-and-learning-hard-1 | Vocabulary and Terminology | Vocabulary · Teaching and learning · Three-way distinctions | en | Hard | 33 | 58 | 0.25 |
| wn-teaching-and-learning-medium-1 | Vocabulary and Terminology | Vocabulary · Teaching and learning · Definitions in context 1 | en | Medium | 24 | 24 | 0 |
| wn-teaching-and-learning-medium-2 | Vocabulary and Terminology | Vocabulary · Teaching and learning · Definitions in context 2 | en | Medium | 23 | 23 | 0 |
| wn-transport-and-machinery-easy-1 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Recognition 1 | en | Easy | 39 | 30 | 0 |
| wn-transport-and-machinery-easy-2 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Recognition 2 | en | Easy | 39 | 30 | 0 |
| wn-transport-and-machinery-easy-3 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Recognition 3 | en | Easy | 39 | 30 | 0 |
| wn-transport-and-machinery-easy-4 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Recognition 4 | en | Easy | 39 | 30 | 0 |
| wn-transport-and-machinery-easy-5 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Recognition 5 | en | Easy | 38 | 29 | 0 |
| wn-transport-and-machinery-easy-6 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Recognition 6 | en | Easy | 38 | 29 | 0 |
| wn-transport-and-machinery-hard-1 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Three-way distinctions 1 | en | Hard | 37 | 65 | 0.25 |
| wn-transport-and-machinery-hard-2 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Three-way distinctions 2 | en | Hard | 36 | 63 | 0.25 |
| wn-transport-and-machinery-hard-3 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Three-way distinctions 3 | en | Hard | 36 | 63 | 0.25 |
| wn-transport-and-machinery-hard-4 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Three-way distinctions 4 | en | Hard | 36 | 63 | 0.25 |
| wn-transport-and-machinery-medium-1 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Definitions in context 1 | en | Medium | 34 | 34 | 0 |
| wn-transport-and-machinery-medium-2 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Definitions in context 2 | en | Medium | 34 | 34 | 0 |
| wn-transport-and-machinery-medium-3 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Definitions in context 3 | en | Medium | 34 | 34 | 0 |
| wn-transport-and-machinery-medium-4 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Definitions in context 4 | en | Medium | 34 | 34 | 0 |
| wn-transport-and-machinery-medium-5 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Definitions in context 5 | en | Medium | 33 | 33 | 0 |
| wn-transport-and-machinery-medium-6 | Vocabulary and Terminology | Vocabulary · Transport and machinery · Definitions in context 6 | en | Medium | 33 | 33 | 0 |
| wn-words-and-communication-easy-1 | Vocabulary and Terminology | Vocabulary · Words and communication · Recognition 1 | en | Easy | 40 | 30 | 0 |
| wn-words-and-communication-easy-2 | Vocabulary and Terminology | Vocabulary · Words and communication · Recognition 2 | en | Easy | 40 | 30 | 0 |
| wn-words-and-communication-easy-3 | Vocabulary and Terminology | Vocabulary · Words and communication · Recognition 3 | en | Easy | 40 | 30 | 0 |
| wn-words-and-communication-easy-4 | Vocabulary and Terminology | Vocabulary · Words and communication · Recognition 4 | en | Easy | 40 | 30 | 0 |
| wn-words-and-communication-easy-5 | Vocabulary and Terminology | Vocabulary · Words and communication · Recognition 5 | en | Easy | 40 | 30 | 0 |
| wn-words-and-communication-easy-6 | Vocabulary and Terminology | Vocabulary · Words and communication · Recognition 6 | en | Easy | 40 | 30 | 0 |
| wn-words-and-communication-hard-1 | Vocabulary and Terminology | Vocabulary · Words and communication · Three-way distinctions 1 | en | Hard | 38 | 67 | 0.25 |
| wn-words-and-communication-hard-2 | Vocabulary and Terminology | Vocabulary · Words and communication · Three-way distinctions 2 | en | Hard | 38 | 67 | 0.25 |
| wn-words-and-communication-hard-3 | Vocabulary and Terminology | Vocabulary · Words and communication · Three-way distinctions 3 | en | Hard | 37 | 65 | 0.25 |
| wn-words-and-communication-hard-4 | Vocabulary and Terminology | Vocabulary · Words and communication · Three-way distinctions 4 | en | Hard | 37 | 65 | 0.25 |
| wn-words-and-communication-medium-1 | Vocabulary and Terminology | Vocabulary · Words and communication · Definitions in context 1 | en | Medium | 35 | 35 | 0 |
| wn-words-and-communication-medium-2 | Vocabulary and Terminology | Vocabulary · Words and communication · Definitions in context 2 | en | Medium | 35 | 35 | 0 |
| wn-words-and-communication-medium-3 | Vocabulary and Terminology | Vocabulary · Words and communication · Definitions in context 3 | en | Medium | 35 | 35 | 0 |
| wn-words-and-communication-medium-4 | Vocabulary and Terminology | Vocabulary · Words and communication · Definitions in context 4 | en | Medium | 35 | 35 | 0 |
| wn-words-and-communication-medium-5 | Vocabulary and Terminology | Vocabulary · Words and communication · Definitions in context 5 | en | Medium | 35 | 35 | 0 |
| wn-words-and-communication-medium-6 | Vocabulary and Terminology | Vocabulary · Words and communication · Definitions in context 6 | en | Medium | 35 | 35 | 0 |
| wn-work-and-organisations-easy-1 | Vocabulary and Terminology | Vocabulary · Work and organisations · Recognition 1 | en | Easy | 37 | 28 | 0 |
| wn-work-and-organisations-easy-2 | Vocabulary and Terminology | Vocabulary · Work and organisations · Recognition 2 | en | Easy | 37 | 28 | 0 |
| wn-work-and-organisations-easy-3 | Vocabulary and Terminology | Vocabulary · Work and organisations · Recognition 3 | en | Easy | 37 | 28 | 0 |
| wn-work-and-organisations-easy-4 | Vocabulary and Terminology | Vocabulary · Work and organisations · Recognition 4 | en | Easy | 37 | 28 | 0 |
| wn-work-and-organisations-easy-5 | Vocabulary and Terminology | Vocabulary · Work and organisations · Recognition 5 | en | Easy | 37 | 28 | 0 |
| wn-work-and-organisations-easy-6 | Vocabulary and Terminology | Vocabulary · Work and organisations · Recognition 6 | en | Easy | 37 | 28 | 0 |
| wn-work-and-organisations-hard-1 | Vocabulary and Terminology | Vocabulary · Work and organisations · Three-way distinctions 1 | en | Hard | 35 | 62 | 0.25 |
| wn-work-and-organisations-hard-2 | Vocabulary and Terminology | Vocabulary · Work and organisations · Three-way distinctions 2 | en | Hard | 35 | 62 | 0.25 |
| wn-work-and-organisations-hard-3 | Vocabulary and Terminology | Vocabulary · Work and organisations · Three-way distinctions 3 | en | Hard | 35 | 62 | 0.25 |
| wn-work-and-organisations-hard-4 | Vocabulary and Terminology | Vocabulary · Work and organisations · Three-way distinctions 4 | en | Hard | 34 | 60 | 0.25 |
| wn-work-and-organisations-medium-1 | Vocabulary and Terminology | Vocabulary · Work and organisations · Definitions in context 1 | en | Medium | 39 | 39 | 0 |
| wn-work-and-organisations-medium-2 | Vocabulary and Terminology | Vocabulary · Work and organisations · Definitions in context 2 | en | Medium | 39 | 39 | 0 |
| wn-work-and-organisations-medium-3 | Vocabulary and Terminology | Vocabulary · Work and organisations · Definitions in context 3 | en | Medium | 39 | 39 | 0 |
| wn-work-and-organisations-medium-4 | Vocabulary and Terminology | Vocabulary · Work and organisations · Definitions in context 4 | en | Medium | 39 | 39 | 0 |
| wn-work-and-organisations-medium-5 | Vocabulary and Terminology | Vocabulary · Work and organisations · Definitions in context 5 | en | Medium | 38 | 38 | 0 |
