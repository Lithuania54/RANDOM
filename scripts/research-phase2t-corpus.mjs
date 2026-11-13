import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const records = [
  ["Q16469722", "Museum visit"],
  ["Q16714941", "Art museum"],
  ["Q16678426", "Art museum"],
  ["Q4165235", "History museum"],
  ["Q323860", "History museum"],
  ["Q11793806", "Museum visit"],
  ["Q1790447", "Museum visit"],
  ["Q5377018", "Museum visit"],
  ["Q15504073", "Museum visit"],
  ["Q18374847", "Museum visit"],
  ["Q12674518", "Museum visit"],
  ["Q97277136", "Museum visit"],
  ["Q5915642", "History museum"],
  ["Q4306097", "Museum visit"],
  ["Q4165208", "History museum"],
  ["Q25404064", "Museum visit"],
  ["Q1865041", "Art museum"],
  ["Q20504412", "Art centre"],
  ["Q18405651", "Art museum"],
  ["Q3013998", "History museum"],
  ["Q15925128", "Transport museum"],
  ["Q140106483", "Museum visit"],
  ["Q123699888", "Museum visit"],
  ["Q4263836", "History museum"],
  ["Q16464897", "Art museum"],
  ["Q110493778", "City viewpoint"],
  ["Q3919007", "Library visit"],
  ["Q1284847", "Architecture visit"],
  ["Q4111356", "Observatory visit"],
  ["Q1497616", "Architecture visit"],
  ["Q4066906", "Architecture visit"],
  ["Q1635759", "Library visit"],
  ["Q1587852", "Architecture visit"],
  ["Q2428485", "Architecture visit"],
  ["Q3113788", "Architecture visit"],
  ["Q4130435", "Architecture visit"],
  ["Q7359968", "Architecture visit"],
  ["Q1257109", "Architecture visit"],
  ["Q12670672", "Architecture visit"],
  ["Q12659215", "Architecture visit"],
  ["Q937290", "Sacred architecture"],
  ["Q2453455", "Sacred architecture"],
  ["Q1283798", "Sacred architecture"],
  ["Q1076328", "Sacred architecture"],
  ["Q1736161", "Sacred architecture"],
  ["Q1640381", "Sacred architecture"],
  ["Q2011885", "Sacred architecture"],
  ["Q2393863", "Sacred architecture"],
  ["Q3586026", "Sacred architecture"],
  ["Q3586134", "Sacred architecture"],
  ["Q1984956", "Sacred architecture"],
  ["Q1522363", "Sacred architecture"],
  ["Q1539380", "Sacred architecture"],
  ["Q7453082", "Park walk"],
  ["Q52194860", "Park walk"],
  ["Q20504339", "Park walk"],
  ["Q20504004", "Park walk"],
  ["Q20503996", "Park walk"],
  ["Q2509362", "Park walk"],
  ["Q20503656", "Park walk"],
  ["Q16469098", "Park walk"],
  ["Q12670627", "Nature viewpoint"],
  ["Q20503759", "Park walk"],
  ["Q18737381", "Park walk"],
  ["Q20503854", "Park walk"],
  ["Q3325973", "Park walk"],
  ["Q4391975", "Park walk"],
  ["Q12654255", "Park walk"],
  ["Q17095068", "Sculpture walk"],
  ["Q9283406", "Hill walk"],
  ["Q12670629", "Hill walk"],
  ["Q2029084", "Bridge walk"],
  ["Q2657645", "Bridge walk"],
  ["Q12650174", "Bridge walk"],
  ["Q4085067", "Bridge walk"],
  ["Q4187341", "Bridge walk"],
  ["Q12654595", "Bridge walk"],
  ["Q12680976", "Bridge walk"],
  ["Q16459241", "Bridge walk"],
  ["Q12679884", "Bridge walk"],
  ["Q15674400", "City square"],
  ["Q1988837", "City square"],
  ["Q5227975", "City square"],
  ["Q1877087", "City square"],
  ["Q4390852", "City square"],
  ["Q15727330", "City square"],
  ["Q18907669", "Public art"],
  ["Q18838264", "Public art"],
  ["Q83238", "Public art"],
  ["Q115104891", "Public art"],
  ["Q107736839", "Public art"],
  ["Q118436005", "Theatre visit"],
  ["Q4400756", "Theatre visit"],
  ["Q20503755", "Theatre visit"],
  ["Q4314885", "Live performance"],
  ["Q11277739", "Market browsing"],
  ["Q11264737", "Market browsing"],
];

const nameOverrides = new Map([
  ["Q4263836", "Markučiai Manor"],
  ["Q20503755", "Vilnius Puppet Theatre Lėlė"],
  ["Q12670627", "Pūčkoriai Exposure"],
  ["Q7453082", "Bernardine Garden"],
  ["Q20503656", "Ozo Park"],
  ["Q18405651", "National Gallery of Art"],
  ["Q11264737", "Halės Market"],
  ["Q1257109", "Vilnius Town Hall"],
  ["Q1587852", "Lukiškės Prison 2.0"],
]);

const headers = {
  "User-Agent": "NearElsewherePhase2T/1.0 (local design review)",
};

async function getJson(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

async function getEntities() {
  const entities = new Map();
  for (let offset = 0; offset < records.length; offset += 50) {
    const ids = records
      .slice(offset, offset + 50)
      .map(([qid]) => qid)
      .join("|");
    const params = new URLSearchParams({
      action: "wbgetentities",
      format: "json",
      props: "labels|descriptions|claims",
      languages: "en|lt",
      ids,
    });
    const data = await getJson(`https://www.wikidata.org/w/api.php?${params}`);
    Object.entries(data.entities).forEach(([qid, entity]) => entities.set(qid, entity));
  }
  return entities;
}

function preferredClaim(entity, property) {
  return entity.claims[property]?.find((claim) => claim.rank !== "deprecated");
}

function plainText(html) {
  return String(html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function getCommons(files) {
  const images = new Map();
  for (let offset = 0; offset < files.length; offset += 40) {
    const titles = files
      .slice(offset, offset + 40)
      .map((file) => `File:${file}`)
      .join("|");
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      redirects: "1",
      titles,
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "800",
    });
    const data = await getJson(`https://commons.wikimedia.org/w/api.php?${params}`);
    Object.values(data.query.pages).forEach((page) => {
      images.set(page.title.replace(/^File:/, ""), page.imageinfo?.[0]);
    });
  }
  return images;
}

async function collect() {
  const entities = await getEntities();
  const files = records.map(([qid]) => {
    const imageClaim = preferredClaim(entities.get(qid), "P18");
    return imageClaim?.mainsnak.datavalue?.value;
  });
  if (files.some((file) => !file)) throw new Error("A selected entity has no P18 image.");
  const commons = await getCommons(files);

  return records.map(([qid, activity]) => {
    const entity = entities.get(qid);
    const coordinate = preferredClaim(entity, "P625")?.mainsnak.datavalue?.value;
    const file = preferredClaim(entity, "P18")?.mainsnak.datavalue?.value;
    const image = commons.get(file);
    if (!coordinate || !image?.thumburl || !image.extmetadata?.LicenseShortName?.value) {
      throw new Error(`Incomplete evidence for ${qid}`);
    }
    const label = entity.labels.en?.value ?? entity.labels.lt?.value;
    const description =
      entity.descriptions.en?.value ?? entity.descriptions.lt?.value ?? "place in Vilnius";
    return {
      qid,
      name: nameOverrides.get(qid) ?? label,
      description,
      longitude: coordinate.longitude,
      latitude: coordinate.latitude,
      activity,
      imageSourceUrl: image.descriptionurl,
      license: image.extmetadata.LicenseShortName.value,
      credit: plainText(image.extmetadata.Artist?.value) || "Wikimedia Commons contributor",
      thumbUrl: image.thumburl,
    };
  });
}

const output = await collect();
if (process.argv.includes("--download")) {
  const outputDirectory = path.resolve("public/images/phase2t-vilnius");
  await mkdir(outputDirectory, { recursive: true });
  for (const place of output) {
    const response = await fetch(place.thumbUrl, { headers });
    if (!response.ok) throw new Error(`${response.status} ${place.thumbUrl}`);
    await writeFile(
      path.join(outputDirectory, `${place.qid.toLowerCase()}.jpg`),
      Buffer.from(await response.arrayBuffer()),
    );
  }
}

process.stdout.write(JSON.stringify(output));
