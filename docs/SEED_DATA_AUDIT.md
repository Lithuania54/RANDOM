# Vilnius Seed Data Audit

## Scope and policy

Audit date: 2026-08-31. All 36 Stage 2 discovery records were checked for name, official address, longitude/latitude, category, current existence, official source, and an OpenStreetMap/Nominatim coordinate cross-check. The available Mapbox Search token was URL-restricted, so no Mapbox Search result is claimed. A conflict or non-singular destination is `needs_review`; an unsupported editorial route label is `unverified`. Only `verified` records may render on a real map.

## Totals

| Outcome | Count |
| --- | ---: |
| Audited | 36 |
| Verified / real-map eligible | 26 |
| Needs review / blocked | 8 |
| Unverified / blocked | 2 |
| Coordinate pairs corrected | 35 |
| Names corrected | 4 |
| Records removed | 0 |

## Record-level audit

Coordinates are `longitude, latitude`. “Legacy → audited” preserves the earlier evidence rather than silently replacing it.

| ID | Name · category · official address | Legacy → audited coordinates | Status | Evidence |
| --- | --- | --- | --- | --- |
| 001 | Open Gallery · art · Švitrigailos g. 29 | `25.2674,54.6675` → `25.2692306,54.6696766` | verified | [official](https://opengallery.lt/en/contacts/) · [OSM](https://www.openstreetmap.org/node/13563807301) |
| 002 | MO Museum · art · Pylimo g. 17 | `25.276,54.6771` → `25.2774967,54.6793497` | verified | [official](https://mo.lt/en/for-your-visit/) · [OSM](https://www.openstreetmap.org/way/25963535) |
| 003 | Energy and Technology Museum · culture · Rinktinės g. 2 | `25.2869,54.6914` → `25.2876605,54.6903349` | verified | [official](https://etm.lt/contacts/) · [OSM](https://www.openstreetmap.org/way/68586429) |
| 004 | Lukiškės Prison 2.0 · culture · Lukiškių skg. 6 | `25.2707,54.6907` → `25.2667870,54.6916655` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/lukiskes-prison-en?lang=en) · [OSM](https://www.openstreetmap.org/way/51081580) |
| 005 | National Gallery of Art · art · Konstitucijos pr. 22 | `25.269,54.6983` → `25.2704613,54.6971906` | verified | [official](https://ndg.lt/contacts.aspx) · [OSM](https://www.openstreetmap.org/way/24569949) |
| 006 | Contemporary Art Centre · art · Vokiečių g. 2 | `25.286,54.6743` → `25.2856992,54.6780388` | verified | [official](https://cac.lt/en/about-the-cac/contact-us/) · [OSM](https://www.openstreetmap.org/way/24570269) |
| 007 | Railway Museum · history · Geležinkelio g. 16 | `25.2842,54.6708` → `25.2842260,54.6702570` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/railway-museum) · [OSM](https://www.openstreetmap.org/node/3765354477) |
| 008 | Literatų Street · walk · Literatų g. | `25.2891,54.6821` → `25.2902839,54.6823177` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/literatai-street2) · [OSM](https://www.openstreetmap.org/way/8021026) |
| 009 | SODAS 2123 · art · Vitebsko g. 21/23 | `25.3068,54.6713` → `25.3041827,54.6745356` | verified | [official](https://sodas2123.lt/kontaktai/) · [OSM](https://www.openstreetmap.org/way/125849550) |
| 010 | Užupis Art Incubator · art · Užupio g. 2/2A | `25.2957,54.6807` → `25.2936202,54.6810335` | verified | [official](https://umi.lt/en/about-us) · [OSM](https://www.openstreetmap.org/way/49509564) |
| 011 | Bernardine Garden · nature · B. Radvilaitės g. 8A | `25.293,54.6835` → `25.2971925,54.6836941` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/bernardine-garden) · [OSM](https://www.openstreetmap.org/relation/8031046) |
| 012 | Sapieha Park · nature · palace at L. Sapiegos g. 13 | `25.3165,54.6951` → `25.3112798,54.6992011` | needs_review | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/museums-galleries/sapieha-palace-en) · [OSM centroid](https://www.openstreetmap.org/relation/3254972); no singular park entrance |
| 013 | Vingis Park · nature · M. K. Čiurlionio g. 100 | `25.2365,54.6834` → `25.2395625,54.6830250` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/vingis-park) · [OSM](https://www.openstreetmap.org/relation/3662657) |
| 014 | Belmontas · nature · Belmonto g. 17 | `25.344,54.6838` → `25.3564571,54.6842365` | verified | [official](https://www.belmontas.lt/kontaktai-en-gb/) · [OSM](https://www.openstreetmap.org/way/92164847) |
| 015 | Pūčkoriai Exposure · viewpoint · Pūčkoriai trail | `25.356,54.6855` → `25.3529910,54.6921710` | verified | [protected-area source](https://lietuvosgamta.lt/en/gamtos-objektas/the-puckoriai-exposure/) · [OSM cross-check](https://www.openstreetmap.org/node/738082549) |
| 016 | Three Crosses Hill · viewpoint · Kalnų Park | `25.2975,54.6864` → `25.2975462,54.6867363` | verified | [Visit Vilnius](https://visitvilnius.lt/en/see/three-crosses-hill) · [OSM](https://www.openstreetmap.org/node/325083016) |
| 017 | Subačius Viewpoint · viewpoint · Maironio/Subačiaus g. | `25.298,54.6764` → `25.3002309,54.6775666` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/latest-tips/date-ideas-in-vilnius/subaciaus-viewpoint) · [OSM](https://www.openstreetmap.org/node/477399208) |
| 018 | Neris River Promenade · walk · no singular address | `25.274,54.691` → unchanged/block | unverified | [city guide](https://www.govilnius.lt/api/files/5e83a143c85c4519d424546b/EN%252525252520Vilnius%252525252520Mini%252525252520Guide.pdf); editorial label lacks an official destination point |
| 019 | Žvėrynas Wooden Streets · walk · neighborhood route | `25.254,54.692` → `25.2510333,54.6946327` | unverified | [official route](https://neakivaizdinisvilnius.lt/en/routes/zverynas-2/) · [OSM neighborhood](https://www.openstreetmap.org/node/32332864); seed name is not a canonical place |
| 020 | **Markučiai Manor** · history · Subačiaus g. 124 | `25.323,54.67` → `25.3254738,54.6738628` | verified | [official](https://vilniausmuziejus.lt/en/museum-branch/markuciai-manor/) · [OSM](https://www.openstreetmap.org/node/5107229119) |
| 021 | Halės Market · food · Pylimo g. 58 | `25.285,54.6689` → `25.2864627,54.6733746` | verified | [Go Vilnius](https://www.govilnius.lt/api/files/66179147fe6751f1aba690b0) · [OSM](https://www.openstreetmap.org/way/26282639) |
| 022 | Paupys Market · food · official: Aukštaičių g. 7 | `25.3023,54.6746` → `25.3030198,54.6785854` | needs_review | [official](https://paupys.lt/paslauga/paupio-turgus/) · [OSM](https://www.openstreetmap.org/node/7765734696) reports Paupio g. 26 |
| 023 | Senatorių Passage · food · Dominikonų g. 11 | `25.288,54.6829` → `25.2855411,54.6811546` | verified | [official](https://www.senatoriupasazas.lt/senatoriu-pasazas-contact-page) · [OSM](https://www.openstreetmap.org/node/12015381057) |
| 024 | Vilnius TV Tower · viewpoint · Sausio 13-osios g. 10 | `25.214,54.687` → `25.2147210,54.6871468` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/television-tower) · [OSM](https://www.openstreetmap.org/node/4515277514) |
| 025 | **Vilnius University Botanical Garden, Kairėnai** · nature · Kairėnų g. 43 | `25.398,54.737` → `25.4013226,54.7356049` | verified | [official](https://www.botanikos-sodas.vu.lt/en/about-us) · [OSM](https://www.openstreetmap.org/way/77935461) |
| 026 | Green Lakes · nature · regional lake group | `25.327,54.79` → `25.3323252,54.7906194` | needs_review | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/green-lakes) · [OSM Lake Balsys centroid](https://www.openstreetmap.org/relation/3065359); no singular destination |
| 027 | **Verkiai Manor Park** · nature · Žaliųjų Ežerų g. 49 | `25.302,54.752` → `25.2928827,54.7480635` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/verkiai-manor) · [OSM](https://www.openstreetmap.org/way/60113496) |
| 028 | Karoliniškės Landscape Reserve · walk · protected area | `25.22,54.695` → `25.2311973,54.6940528` | needs_review | [municipality](https://aplinka.vilnius.lt/aplinkos-kokybe/krastovaizdis/saugomos-teritorijos/) · [OSM centroid](https://www.openstreetmap.org/relation/8724733); no access point |
| 029 | Tuskulėnai Peace Park · history · Žirmūnų g. 1F | `25.306,54.713` → `25.3030159,54.6988536` | verified | [official](https://tuskulenumemorialas.lt/en/about-us/kontaktai/) · [OSM](https://www.openstreetmap.org/node/3571602001) |
| 030 | Rasos Cemetery · history · Rasų g. 32 | `25.31,54.666` → `25.3068798,54.6681329` | verified | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/rasu-cemetery) · [OSM](https://www.openstreetmap.org/relation/5730752) |
| 031 | **Bastion of the Vilnius Defence Wall** · history · Bokšto g. 20 | `25.298,54.677` → `25.2928365,54.6770938` | verified | [official](https://lnm.lt/en/museums/bastion-of-the-vilnius-defence-wall/) · [OSM](https://www.openstreetmap.org/way/1386286056) |
| 032 | Church Heritage Museum · culture · official: Šv. Mykolo g. 9 | `25.289,54.684` → `25.2922394,54.6828102` | needs_review | [official](https://www.bpmuziejus.lt/treasury/) · [OSM](https://www.openstreetmap.org/node/948810622) reports Maironio g. 9 |
| 033 | House of Histories · history · T. Kosciuškos g. 3 | `25.279,54.689` → `25.2957413,54.6894517` | verified | [official](https://lnm.lt/en/museums/house-of-histories/) · [OSM](https://www.openstreetmap.org/way/110022872) |
| 034 | Palace of the Grand Dukes · history · official: Katedros a. 4 | `25.289,54.685` → `25.2894439,54.6862083` | needs_review | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/the-palace-of-the-grand-dukes-of-lithuania) · [OSM](https://www.openstreetmap.org/way/52710382) reports no. 3 |
| 035 | Vilnius University Courtyards · architecture · Universiteto g. 3; visitor entrance no. 5 | `25.287,54.683` → `25.2866842,54.6826560` | needs_review | [official](https://www.muziejus.vu.lt/en/visit/visiting-infomation) · [OSM](https://www.openstreetmap.org/node/2352303511); exact visitor anchor unresolved |
| 036 | Glass Quarter · walk · four-street area | `25.284,54.679` → `25.2853444,54.6808749` | needs_review | [Go Vilnius](https://www.govilnius.lt/visit-vilnius/places/glass-quarter) · [OSM Stiklių g.](https://www.openstreetmap.org/way/8020755); no canonical point |

## Material corrections and gates

The most consequential corrections are Lukiškės Prison, Contemporary Art Centre, Užupis Art Incubator, Belmontas, Pūčkoriai Exposure, Tuskulėnai Peace Park, House of Histories, and the Bastion. MO Museum is verified at **Pylimo g. 17** and **25.2774967, 54.6793497** against its official visit page and OSM way `25963535`.

The seed export now supplies audited metadata directly; legacy coordinate literals remain only as historical inputs and are never returned. `verifiedVilniusDiscoveries` gates both Explore and real design-review Mapbox surfaces. `reviewRequiredVilniusDiscoveries` feeds the labeled development queue. Promotion requires resolving every source conflict or selecting a documented entrance/feature point; visual plausibility is not evidence.
