import { verifiedVilniusDiscoveries } from "@/data/seed/vilnius-discoveries";
import { additionalReviewPlaces } from "./additional-review-places";
import type {
  Discovery,
  DiscoveryCategory,
  DiscoveryTrait,
  LensId,
} from "@/features/discoveries/discovery";
import {
  getDiscoveryMedia,
  type DiscoveryMedia,
} from "@/features/discoveries/discovery-media";

export type Phase2TActivityLabel =
  | "Architecture visit"
  | "Art centre"
  | "Art museum"
  | "Botanical garden"
  | "Bridge walk"
  | "City square"
  | "City viewpoint"
  | "Hill walk"
  | "History museum"
  | "Library visit"
  | "Lake visit"
  | "Live performance"
  | "Market browsing"
  | "Memorial visit"
  | "Museum visit"
  | "Nature viewpoint"
  | "Observatory visit"
  | "Park walk"
  | "Public art"
  | "Restaurant visit"
  | "Sacred architecture"
  | "Sculpture walk"
  | "Sports venue"
  | "Theatre visit"
  | "Transport museum";

export interface Phase2TContentEvidence {
  identitySourceUrl: string;
  coordinateSourceUrl: string;
  imageSourceUrl: string;
  sourceStatus: "source-linked";
  imageStatus: "exact-place";
  licenseStatus: "free-license-recorded";
  researchBasis: "wikidata-p18" | "audited-canonical" | "source-curated";
}

export interface Phase2TReviewPlace extends Discovery {
  activityLabel: Phase2TActivityLabel;
  contentEvidence: Phase2TContentEvidence;
}

export interface RawReviewPlace {
  qid: string;
  name: string;
  description: string;
  longitude: number;
  latitude: number;
  activity: Phase2TActivityLabel;
  imageSourceUrl: string;
  license: string;
  credit: string;
  observedAt?: string;
}

const rawReviewPlaces: readonly RawReviewPlace[] = [
  {
    qid: "Q16469722",
    name: "Money Museum of the Bank of Lithuania",
    description: "museum in Vilnius",
    longitude: 25.28239167,
    latitude: 54.68662222,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Pinig%C5%B3_muziejus_nuo_Gedimino_prospekto,_Vilnius.JPG",
    license: "CC BY-SA 3.0",
    credit: "Bearas",
  },
  {
    qid: "Q16714941",
    name: "Vytautas Kasiulis Museum of Art",
    description: "place in Vilnius",
    longitude: 25.2784,
    latitude: 54.6902,
    activity: "Art museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Palac_Towarzystwa_Przyjaciol_Nauk_in_Vilnius.JPG",
    license: "CC BY-SA 3.0",
    credit: "Alma Pater",
  },
  {
    qid: "Q16678426",
    name: "Museum of the Radvilas Palace",
    description: "place in Vilnius",
    longitude: 25.2803,
    latitude: 54.6839,
    activity: "Art museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Wilno_Radziwi%C5%82%C5%82_Palace_Januszowski_2025_(cropped).jpg",
    license: "CC BY-SA 4.0",
    credit: "Bornholm",
  },
  {
    qid: "Q4165235",
    name: "Venclovų namai-muziejus",
    description: "house-museum of Venclova Family in Vilnius",
    longitude: 25.273333333333,
    latitude: 54.686111111111,
    activity: "History museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Museum_of_Venclova_Family01.JPG",
    license: "CC BY-SA 3.0",
    credit: "Alma Pater",
  },
  {
    qid: "Q323860",
    name: "Museum of Occupations and Freedom Fights",
    description: "museum in Vilnius, Lithuania",
    longitude: 25.270591666666668,
    latitude: 54.68787777777778,
    activity: "History museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius,_Gedimino_prospektas_40_(3).jpg",
    license: "CC BY-SA 4.0",
    credit: "Terminator216",
  },
  {
    qid: "Q11793806",
    name: "New Arsenal",
    description: "part of the National Museum of Lithuania",
    longitude: 25.289137739280797,
    latitude: 54.68738908747987,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_National_Museum_-_panoramio.jpg",
    license: "CC BY 3.0",
    credit: "Keith Ruffles",
  },
  {
    qid: "Q1790447",
    name: "National Museum of Lithuania",
    description: "museum in Vilnius, Lithuania",
    longitude: 25.289167,
    latitude: 54.687222,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:LNM_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "Augustas Didžgalvis",
  },
  {
    qid: "Q5377018",
    name: "Energy and Technology Museum",
    description: "science museum in Vilnius",
    longitude: 25.287515,
    latitude: 54.690354,
    activity: "Museum visit",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Technikosmuziejus1.JPG",
    license: "CC BY-SA 3.0",
    credit: "Rimantas Lazdynas",
  },
  {
    qid: "Q15504073",
    name: "Lithuanian Theater, Music and Cinema Museum",
    description: "museum in Lithuania",
    longitude: 25.2809,
    latitude: 54.6813,
    activity: "Museum visit",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:OskierkiPalac2.jpg",
    license: "Public domain",
    credit: "Alma Pater",
  },
  {
    qid: "Q18374847",
    name: "Old Arsenal",
    description: "part of the National Museum of Lithuania",
    longitude: 25.291466469614846,
    latitude: 54.68827460790596,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:TDDM_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "Augustas Didžgalvis",
  },
  {
    qid: "Q12674518",
    name: "Museum of Applied Arts and Design of the LNMA",
    description: "place in Vilnius",
    longitude: 25.292273,
    latitude: 54.68809,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Taikomosios_dailes_muziejus,_2006-08-08.jpg",
    license: "CC BY-SA 3.0",
    credit: "Algirdas at Lithuanian Wikipedia",
  },
  {
    qid: "Q97277136",
    name: "Amber Museum-Gallery",
    description: "museum in Vilnius",
    longitude: 25.29039462870365,
    latitude: 54.68303353892857,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_Bernsteinmuseum_Schiff_2.jpg",
    license: "CC BY-SA 4.0",
    credit: "Zairon",
  },
  {
    qid: "Q5915642",
    name: "House of the Signatories",
    description: "memorial museum in Vilnius, Lithuania",
    longitude: 25.28944444,
    latitude: 54.68222222,
    activity: "History museum",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:House_of_Signatories.jpg",
    license: "CC BY 2.5",
    credit: "Julius",
  },
  {
    qid: "Q4306097",
    name: "Adam Mickiewicz Museum",
    description: "museum in Vilnius",
    longitude: 25.291583,
    latitude: 54.683389,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Adam_Mickiewicz_Museum_in_Vilnius_02.jpg",
    license: "CC BY 4.0",
    credit: "Derbrauni",
  },
  {
    qid: "Q4165208",
    name: "Marija and Jurgis Šlapelis House-Museum",
    description: "museum in Lithuania",
    longitude: 25.2894,
    latitude: 54.6815,
    activity: "History museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Marija_and_Jurgis_Slapelis_House_and_Museum.JPG",
    license: "CC BY-SA 3.0",
    credit: "Alma Pater",
  },
  {
    qid: "Q25404064",
    name: "Church Heritage Museum in Vilnius",
    description: "museum in Lithuania",
    longitude: 25.292222,
    latitude: 54.682778,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilniaus_%C5%A0v._Mykolo_ba%C5%BEny%C4%8Dios_interjeras_-_pagrindin%C4%97_Ba%C5%BEnytinio_paveldo_muziejaus_ekspozicin%C4%97_erdv%C4%97.jpg",
    license: "CC BY-SA 4.0",
    credit: "Bažnytinio paveldo muziejus",
  },
  {
    qid: "Q1865041",
    name: "Lithuanian National Museum of Art",
    description: "museum in Vilnius, Lithuania",
    longitude: 25.29,
    latitude: 54.68083333,
    activity: "Art museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Lietuvos_nacionalinis_dail%C4%97s_muziejus.jpg",
    license: "CC BY-SA 4.0",
    credit: "Gintarė Grigėnaite",
  },
  {
    qid: "Q20504412",
    name: "Contemporary Art Centre",
    description: "Art gallery in Vilnius, Lithuania",
    longitude: 25.28583333,
    latitude: 54.67805556,
    activity: "Art centre",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:SMC_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "Augustas Didžgalvis",
  },
  {
    qid: "Q18405651",
    name: "National Gallery of Art",
    description: "art gallery in Vilnius, Lithuania",
    longitude: 25.2703789,
    latitude: 54.696887,
    activity: "Art museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:NDG_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q3013998",
    name: "Vilna Gaon Jewish Museum of Jewish History",
    description: "museum in Vilnius",
    longitude: 25.278333333333332,
    latitude: 54.67388888888889,
    activity: "History museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Tolerancijos_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "Augustas Didžgalvis",
  },
  {
    qid: "Q15925128",
    name: "Railway Museum in Lithuania",
    description: "transport museum in Vilnius, Lithuania",
    longitude: 25.2839,
    latitude: 54.67,
    activity: "Transport museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Lithuanian_Railway_Museum_1.JPG",
    license: "CC BY-SA 3.0",
    credit: "Alma Pater",
  },
  {
    qid: "Q140106483",
    name: "Centre for Wooden Architecture",
    description: "museum in Vilnius",
    longitude: 25.3113,
    latitude: 54.6822,
    activity: "Museum visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Centre_for_Wooden_Architecture,_May_2026,_building_(1).jpg",
    license: "CC0",
    credit: "Bdx",
  },
  {
    qid: "Q123699888",
    name: "Automuseum Vilnius",
    description: "automobile museum",
    longitude: 25.27355,
    latitude: 54.665112,
    activity: "Museum visit",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Muziejaus_eksponatai.jpg",
    license: "CC BY 4.0",
    credit: "Auto Muziejus",
  },
  {
    qid: "Q4263836",
    name: "Markučiai Manor",
    description: "museum in Lithuania",
    longitude: 25.32527778,
    latitude: 54.67388889,
    activity: "History museum",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Alexander_Pushkin_Museum_in_Vilnius03.JPG",
    license: "CC BY-SA 3.0",
    credit: "Alma Pater",
  },
  {
    qid: "Q16464897",
    name: "MO Museum",
    description: "modern art museum in Vilnius, Lithuania",
    longitude: 25.27777777777778,
    latitude: 54.67944444444444,
    activity: "Art museum",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Mo_Museum,_Vilnius.jpg",
    license: "CC BY 2.0",
    credit: "Felix Winkelnkemper",
  },
  {
    qid: "Q110493778",
    name: "Vilnius Cathedral Bell Tower",
    description: "tower in Vilnius, Lithuania",
    longitude: 25.286660956121565,
    latitude: 54.68581591851794,
    activity: "City viewpoint",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Belfry_of_Vilnius_Cathedral_(8123141716).jpg",
    license: "CC BY-SA 2.0",
    credit: "Guillaume Speurt from Vilnius, Lithuania",
  },
  {
    qid: "Q3919007",
    name: "Wroblewski Library of the Lithuanian Academy of Sciences",
    description: "library",
    longitude: 25.2873,
    latitude: 54.688,
    activity: "Library visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Library_of_the_Lithuanian_Academy_of_Sciences_in_Vilnius1.JPG",
    license: "CC BY-SA 3.0",
    credit: "Alma Pater",
  },
  {
    qid: "Q1284847",
    name: "Palace of the Grand Dukes of Lithuania",
    description: "palace in Vilnius, Lithuania",
    longitude: 25.288963,
    latitude: 54.685851,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Valdovu_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "Augustas Didžgalvis",
  },
  {
    qid: "Q4111356",
    name: "Astronomical Observatory of Vilnius University",
    description: "observatory in Vilnius, Lithuania",
    longitude: 25.2865,
    latitude: 54.6831,
    activity: "Observatory visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_University.Observatory.jpg",
    license: "CC BY-SA 3.0",
    credit: "Photograph taken by Algirdas",
  },
  {
    qid: "Q1497616",
    name: "Gediminas' Tower",
    description: "castle in Vilnius, Lithuania",
    longitude: 25.290685,
    latitude: 54.686759,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Gedimino_pilis_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q4066906",
    name: "Vilnius University Central Campus",
    description: "university campus in Vilnius, Lithuania",
    longitude: 25.287222,
    latitude: 54.6825,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_University_campus_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q1635759",
    name: "Martynas Mažvydas National Library of Lithuania",
    description: "national library",
    longitude: 25.26361111,
    latitude: 54.69083333,
    activity: "Library visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Lietuvos_nacionalin%C4%97_Martyno_Ma%C5%BEvydo_bibliotekos_pastatas_(2016_m.).jpg",
    license: "CC BY-SA 4.0",
    credit: "Nacionaline biblioteka",
  },
  {
    qid: "Q1587852",
    name: "Lukiškės Prison 2.0",
    description: "building complex in Vilnius, Lithuania",
    longitude: 25.26638889,
    latitude: 54.69138889,
    activity: "Architecture visit",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Luki%C5%A1k%C4%97s_Prison.jpg",
    license: "CC BY-SA 3.0",
    credit: "Juliux",
  },
  {
    qid: "Q2428485",
    name: "Vileišis Palace",
    description: "Neo-baroque style architectural ensemble in Vilnius",
    longitude: 25.305438888889,
    latitude: 54.695158333333,
    activity: "Architecture visit",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Vileishis_Palace1.jpg",
    license: "Public domain",
    credit: "Alma Pater",
  },
  {
    qid: "Q3113788",
    name: "Sapieha Palace",
    description: "Baroque style palace in Vilnius, Lithuania",
    longitude: 25.31388889,
    latitude: 54.69861111,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Main_fa%C3%A7ade_of_the_Sapiegos_Palace_in_Antakalnis_eldership_in_Vilnius,_Lithuania_in_2024.jpg",
    license: "CC BY-SA 4.0",
    credit: "Pofka",
  },
  {
    qid: "Q4130435",
    name: "Verkiai Palace",
    description: "building in Lithuania",
    longitude: 25.2925,
    latitude: 54.747777777778,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Lithuania_Vilnius_Verkiai_palace.jpg",
    license: "CC BY-SA 3.0",
    credit: "Wojsyl",
  },
  {
    qid: "Q7359968",
    name: "Rokantiškės Castle",
    description: "castle in Rokantiškės, Lithuania",
    longitude: 25.391,
    latitude: 54.69,
    activity: "Architecture visit",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Rokantiskes.jpg",
    license: "CC BY-SA 3.0",
    credit: "Juliux",
  },
  {
    qid: "Q1257109",
    name: "Vilnius Town Hall",
    description: "city hall in Vilnius, Lithuania",
    longitude: 25.287,
    latitude: 54.678,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilniaus_Rotuse_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "Augustas Didžgalvis",
  },
  {
    qid: "Q12670672",
    name: "Raduškevičius Palace",
    description: "Lithuanian palace",
    longitude: 25.2814,
    latitude: 54.6925,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Raduszkiewicz_House_in_Vilnius2.jpg",
    license: "Public domain",
    credit: "Alma Pater",
  },
  {
    qid: "Q12659215",
    name: "Kairėnai Manor",
    description: "place in Vilnius",
    longitude: 25.40166667,
    latitude: 54.73333333,
    activity: "Architecture visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilniaus_universiteto_botanikos_sodas._Arklides.jpg",
    license: "CC BY-SA 3.0",
    credit: "Original uploader was Arz at lt.wikipedia",
  },
  {
    qid: "Q937290",
    name: "Church of St. Anne, Vilnius",
    description: "church in Vilnius",
    longitude: 25.293333333333,
    latitude: 54.683055555556,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:St._Anne%27s_Church_Exterior_3,_Vilnius,_Lithuania_-_Diliff.jpg",
    license: "CC BY-SA 3.0",
    credit: "Diliff",
  },
  {
    qid: "Q2453455",
    name: "Church of St. Francis and St. Bernard",
    description: "church building in Vilnius, Lithuania",
    longitude: 25.293888888889,
    latitude: 54.683055555556,
    activity: "Sacred architecture",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Bernardine_in_Vilnius.jpg",
    license: "CC BY 3.0",
    credit: "Juliux",
  },
  {
    qid: "Q1283798",
    name: "Church of St. Peter and St. Paul, Vilnius",
    description: "church",
    longitude: 25.30638888888889,
    latitude: 54.69416666666667,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_Sts_Peter_et_Paul_Church_01.jpg",
    license: "CC BY-SA 4.0",
    credit: "Scotch Mist",
  },
  {
    qid: "Q1076328",
    name: "Choral Synagogue of Vilnius",
    description: "synagogue in Vilnius, Lithuania",
    longitude: 25.281388888889,
    latitude: 54.676111111111,
    activity: "Sacred architecture",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Vilniaus_sinagoga.jpg",
    license: "Public domain",
    credit: "Kontis Šatūnas",
  },
  {
    qid: "Q1736161",
    name: "Cathedral of the Theotokos, Vilnius",
    description: "eastern Orthodox cathedral in Vilnius, Lithuania",
    longitude: 25.29222222222222,
    latitude: 54.681111111111115,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Cathedral_of_the_Theotokos_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q1640381",
    name: "Orthodox Church of the Holy Spirit, Vilnius",
    description: "church building in Vilnius, Lithuania",
    longitude: 25.290861111111,
    latitude: 54.675547222222,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Orthodox_Church_of_the_Holy_Spirit_in_Vilnius2.JPG",
    license: "Public domain",
    credit: "Alma Pater",
  },
  {
    qid: "Q2011885",
    name: "Church of St. Theresa",
    description: "Catholic church building in Vilnius, Lithuania.",
    longitude: 25.289636111111,
    latitude: 54.674952777778,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Church_of_Saint_Teresa_and_Gate_of_Dawn_in_Vilnius,_Lithuania_(June_14,_2015).jpg",
    license: "CC BY-SA 2.0",
    credit: "Guillaume Speurt",
  },
  {
    qid: "Q2393863",
    name: "Church of St. Bartholomew, Vilnius",
    description: "church building in Vilnius, Lithuania",
    longitude: 25.297619444444,
    latitude: 54.680366666667,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Lithuania_Vilnius_St._Batholomew_church.jpg",
    license: "CC BY-SA 3.0",
    credit: "Wojsyl",
  },
  {
    qid: "Q3586026",
    name: "Evangelical Lutheran Church in Vilnius",
    description: "church building in Vilnius, Lithuania",
    longitude: 25.282777777777778,
    latitude: 54.67916666666667,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Evangelical_Lutheran_Church_in_Vilnius.jpg",
    license: "Public domain",
    credit: "Alma Pater",
  },
  {
    qid: "Q3586134",
    name: "Evangelical Reformed Church in Vilnius",
    description: "church building in Vilnius, Lithuania",
    longitude: 25.278055555555557,
    latitude: 54.68138888888889,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilniaus_evangelik%C5%B3_reformat%C5%B3_ba%C5%BEny%C4%8Dia.JPG",
    license: "CC BY-SA 3.0",
    credit: "Bearas",
  },
  {
    qid: "Q1984956",
    name: "Church of St. Catherine",
    description: "church in Vilnius",
    longitude: 25.281063888889,
    latitude: 54.681888888889,
    activity: "Sacred architecture",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Catherine%27s_Church.jpg",
    license: "CC BY-SA 3.0",
    credit: "Juliux",
  },
  {
    qid: "Q1522363",
    name: "Dominican Church of the Holy Spirit",
    description: "church in Vilnius",
    longitude: 25.284577777778,
    latitude: 54.6812,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Dominikon%C5%B3_Street_in_Vilnius,_Lithuania_in_2007.jpg",
    license: "Public domain",
    credit: "Umnik",
  },
  {
    qid: "Q1539380",
    name: "Church of St. Casimir, Vilnius",
    description: "church",
    longitude: 25.288541666667,
    latitude: 54.677647222222,
    activity: "Sacred architecture",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Church_of_St._Casimir_in_Vilnius_(Wilno).JPG",
    license: "CC BY-SA 3.0",
    credit: "Pudelek (Marcin Szala)",
  },
  {
    qid: "Q7453082",
    name: "Bernardine Garden",
    description: "park in Vilnius, Lithuania",
    longitude: 25.29694444,
    latitude: 54.68333333,
    activity: "Park walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Bernardinai_garden.jpg",
    license: "CC BY-SA 3.0",
    credit: "Pofka",
  },
  {
    qid: "Q52194860",
    name: "Chiune Sugihara Sakura Park",
    description: "park in Vilnius, Lithuania",
    longitude: 25.272222222222,
    latitude: 54.695555555556,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:LTU-VNO_Sugihara_Park_sakura_cherry_trees_2022.jpg",
    license: "CC BY-SA 4.0",
    credit: "Q8682",
  },
  {
    qid: "Q20504339",
    name: "Reformers Square",
    description: "urban park in Vilnius, Lithuania",
    longitude: 25.27625,
    latitude: 54.681622,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Reformatu_square_in_Vilnius_(8123278437).jpg",
    license: "CC BY-SA 2.0",
    credit: "Guillaume Speurt from Vilnius, Lithuania",
  },
  {
    qid: "Q20504004",
    name: "Missionary Gardens",
    description: "Park in Vilnius, Lithuania",
    longitude: 25.300201,
    latitude: 54.678071,
    activity: "Park walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Misionieri%C5%B3_sodai.jpg",
    license: "CC BY 3.0",
    credit: "Andrius Narbutas",
  },
  {
    qid: "Q20503996",
    name: "Sapieha Palace Park",
    description: "park in Vilnius, Lithuania",
    longitude: 25.310398,
    latitude: 54.69902,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Sapieg%C5%B3_r%C5%ABm%C5%B3_parkas_2018.jpg",
    license: "CC BY-SA 4.0",
    credit: "Dubysa",
  },
  {
    qid: "Q2509362",
    name: "Vingis Park",
    description: "park in Vilnius, Lithuania",
    longitude: 25.2397,
    latitude: 54.6833,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vingio_parkas%E2%80%932019_08_(1).jpg",
    license: "CC BY-SA 4.0",
    credit: "Stroncis",
  },
  {
    qid: "Q20503656",
    name: "Ozo Park",
    description: "park in Vilnius, Lithuania",
    longitude: 25.282699,
    latitude: 54.717873,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Ozo_parkas_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q16469098",
    name: "Pavilnys Regional Park",
    description: "park in Vilnius, Lithuania",
    longitude: 25.33333333,
    latitude: 54.7,
    activity: "Park walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Antakalnio_draustinis.JPG",
    license: "Public domain",
    credit: "Šarūnas Šimkus",
  },
  {
    qid: "Q12670627",
    name: "Pūčkoriai Exposure",
    description: "outcrop in Vilnius, Lithuania",
    longitude: 25.35271111,
    latitude: 54.69191944,
    activity: "Nature viewpoint",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:P%C5%AB%C4%8Dkori%C5%B3Atodanga.JPG",
    license: "CC BY-SA 3.0",
    credit: "Original uploader was Andrjusgeo at lt.wikipedia",
  },
  {
    qid: "Q20503759",
    name: "Karoliniskes Landscape Reserve",
    description: "place in Vilnius",
    longitude: 25.23194444,
    latitude: 54.6925,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Karolini%C5%A1ki%C5%B3_draustinis.JPG",
    license: "Public domain",
    credit: "Šarūnas Šimkus",
  },
  {
    qid: "Q18737381",
    name: "Belmontas Botanical-zoological Reserve",
    description: "place in Vilnius",
    longitude: 25.32583333,
    latitude: 54.68111111,
    activity: "Park walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Belmonto_draustinis_1.JPG",
    license: "Public domain",
    credit: "Šarūnas",
  },
  {
    qid: "Q20503854",
    name: "Markučiai Landscape Reserve",
    description: "protected area in Vilnius, Lithuania",
    longitude: 25.33805556,
    latitude: 54.67277778,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Marku%C4%8Diai_park_in_autumn.jpg",
    license: "CC BY 2.0",
    credit: "Artiom P from Vilnius, Lithuanian",
  },
  {
    qid: "Q3325973",
    name: "Neris Regional Park",
    description: "park in Vilnius, Lithuania",
    longitude: 25.22529722,
    latitude: 54.751575,
    activity: "Park walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Skardis_netoli_Air%C4%97n%C5%B3.JPG",
    license: "Public domain",
    credit: "Šarūnas Šimkus",
  },
  {
    qid: "Q4391975",
    name: "Verkiai Regional Park",
    description: "park in Lithuania",
    longitude: 25.3,
    latitude: 54.7833,
    activity: "Park walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Verki%C5%B3_mi%C5%A1kas.jpg",
    license: "CC0",
    credit: "7elteven",
  },
  {
    qid: "Q12654255",
    name: "Ežerėliai Geomorphological Reserve",
    description: "place in Vilnius",
    longitude: 25.31027778,
    latitude: 54.76388889,
    activity: "Park walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Ezerelio_draustinis2011.jpg",
    license: "CC BY-SA 3.0",
    credit: "Anaiptol",
  },
  {
    qid: "Q17095068",
    name: "Paneriai sculpture park",
    description: "park in Vilnius, Lithuania",
    longitude: 25.145278,
    latitude: 54.632222,
    activity: "Sculpture walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Paneriai_Sculpture_Park,_panorama.jpeg",
    license: "Public domain",
    credit: "Powermelon at Lithuanian Wikipedia",
  },
  {
    qid: "Q9283406",
    name: "Castle Hill",
    description: "Hill in Vilnius, Lithuania",
    longitude: 25.2914,
    latitude: 54.6867,
    activity: "Hill walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Vilnius-Innenstadt05.jpg",
    license: "CC BY-SA 3.0",
    credit: "Nikater",
  },
  {
    qid: "Q12670629",
    name: "Pūčkoriai hillfort",
    description: "hillfort in Vilnius, Lithuania",
    longitude: 25.36947222,
    latitude: 54.68922222,
    activity: "Hill walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Puckoriu-piliakalnis.jpg",
    license: "Public domain",
    credit: "Kontis Šatūnas",
  },
  {
    qid: "Q2029084",
    name: "Green Bridge",
    description: "road bridge in Vilnius, Lithuania",
    longitude: 25.28,
    latitude: 54.691388888889,
    activity: "Bridge walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Green_Bridge_of_Vilnius_2015.JPG",
    license: "CC BY-SA 3.0",
    credit: "Barzdonas",
  },
  {
    qid: "Q2657645",
    name: "Mindaugas Bridge",
    description: "bridge in Vilnius, Lithuania",
    longitude: 25.288333333333,
    latitude: 54.688888888889,
    activity: "Bridge walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Mindaugo_tiltas_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q12650174",
    name: "White Bridge",
    description: "bridge in Vilnius, Lithuania",
    longitude: 25.2725,
    latitude: 54.69277777777778,
    activity: "Bridge walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Baltasis_tiltas1_2006-08-08.jpg",
    license: "CC BY-SA 3.0",
    credit: "Algirdas at Lithuanian Wikipedia",
  },
  {
    qid: "Q4085067",
    name: "Bernardine Bridge",
    description: "bridge in Vilnius",
    longitude: 25.29361111111111,
    latitude: 54.68175,
    activity: "Bridge walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Bernardin%C5%B3_tiltas_2013.JPG",
    license: "CC BY-SA 3.0",
    credit: "Bearas",
  },
  {
    qid: "Q4187341",
    name: "Užupis Bridge",
    description: "bridge in Vilnius, Lithuania",
    longitude: 25.292555555555555,
    latitude: 54.68047222222222,
    activity: "Bridge walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Uzupio-tiltas.jpg",
    license: "Public domain",
    credit: "Kontis Šatūnas",
  },
  {
    qid: "Q12654595",
    name: "Fluxus Bridge",
    description: "bridge in Vilnius, Lithuania",
    longitude: 25.2955883,
    latitude: 54.6821526,
    activity: "Bridge walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Dailes_akademijos_tiltas.JPG",
    license: "CC BY-SA 3.0",
    credit: "Vilnietis at Lithuanian Wikipedia",
  },
  {
    qid: "Q12680976",
    name: "Žvėrynas Bridge",
    description: "bridge in Vilnius, Lithuania",
    longitude: 25.258869,
    latitude: 54.69048,
    activity: "Bridge walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Zverynas_bridge_June_2022.jpg",
    license: "CC BY-SA 4.0",
    credit: "Mindaur",
  },
  {
    qid: "Q16459241",
    name: "Liubarto Bridge",
    description: "bridge in Vilnius, Lithuania",
    longitude: 25.25826366972014,
    latitude: 54.68889228603792,
    activity: "Bridge walk",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Liubarto_tiltas,_2006-08-08.jpg",
    license: "CC BY-SA 3.0",
    credit: "Original uploader was Algirdas at lt.wikipedia",
  },
  {
    qid: "Q12679884",
    name: "Šilas Bridge",
    description: "bridge in Vilnius, Lithuania",
    longitude: 25.30694444,
    latitude: 54.70555556,
    activity: "Bridge walk",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:%C5%A0ilo_tiltas_1.JPG",
    license: "Public domain",
    credit: "Hugo.arg ( talk )",
  },
  {
    qid: "Q15674400",
    name: "Vinco Kudirkos Square",
    description: "square in Vilnius, Lithuania",
    longitude: 25.28044,
    latitude: 54.687452,
    activity: "City square",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vincas_Kudirka_Square,_Vilnius_-_52576839433.jpg",
    license: "CC BY 2.0",
    credit: "Felix Winkelnkemper",
  },
  {
    qid: "Q1988837",
    name: "Cathedral Square",
    description: "public square in Vilnius, Lithuania",
    longitude: 25.2875,
    latitude: 54.68527778,
    activity: "City square",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Gedimino_kalnas_88.jpg",
    license: "CC BY-SA 4.0",
    credit: "Gytis Grižas https://www.wikidata.org/wiki/Q16452479",
  },
  {
    qid: "Q5227975",
    name: "Daukanto Square",
    description: "square in Vilnius, Lithuania",
    longitude: 25.28611111,
    latitude: 54.68361111,
    activity: "City square",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_presidential_palace.jpg",
    license: "CC BY-SA 3.0",
    credit: "Marcin Białek",
  },
  {
    qid: "Q1877087",
    name: "Lukiškės Square",
    description: "square in Vilnius, Lithuania",
    longitude: 25.270829,
    latitude: 54.689393,
    activity: "City square",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Lukiskiu_aikste_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q4390852",
    name: "Vilnius Town Hall Square",
    description: "urban square in Vilnius, Lithuania",
    longitude: 25.2873,
    latitude: 54.6787,
    activity: "City square",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Rotuses_aikste_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q15727330",
    name: "Europa Square in Vilnius",
    description: "square in Lithuania",
    longitude: 25.27777778,
    latitude: 54.69555556,
    activity: "City square",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Europa_Square_in_Vilnius.JPG",
    license: "CC BY-SA 3.0",
    credit: "Bearas",
  },
  {
    qid: "Q18907669",
    name: "Mindaugas Monument in Vilnius",
    description: "monument in Lithuania",
    longitude: 25.288722222222223,
    latitude: 54.68747222222222,
    activity: "Public art",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Nacionalinsi_muziejus_ir_skulpt%C5%ABra.jpg",
    license: "CC BY-SA 3.0",
    credit: "Bearas",
  },
  {
    qid: "Q18838264",
    name: "Gediminas Monument in Vilnius",
    description: "monument in Lithuania",
    longitude: 25.288557,
    latitude: 54.685268,
    activity: "Public art",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Palace_of_the_Grand_Dukes_of_Lithuania_and_Gediminas_Monument,_Vilnius.jpg",
    license: "CC BY-SA 4.0",
    credit: "Pofka",
  },
  {
    qid: "Q83238",
    name: "Three Crosses",
    description: "monument in Lithuania",
    longitude: 25.2975462,
    latitude: 54.6867363,
    activity: "Public art",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Three_Crosses_monument_at_sunset_(8178265580).jpg",
    license: "CC BY-SA 2.0",
    credit: "Guillaume Speurt from Vilnius, Lithuania",
  },
  {
    qid: "Q115104891",
    name: "Mermaid of Užupis",
    description: "statue in Vilnius, Lithuania",
    longitude: 25.2925,
    latitude: 54.68055555555556,
    activity: "Public art",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:U%C5%BEupis_Mermaid.JPG",
    license: "CC BY-SA 3.0",
    credit: "Michelle Roses",
  },
  {
    qid: "Q107736839",
    name: "Angel of Užupis",
    description: "statue and column in Vilnius",
    longitude: 25.295412804688983,
    latitude: 54.680628235343384,
    activity: "Public art",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:The_Uzupis_Angel_(7932213486).jpg",
    license: "CC BY-SA 2.0",
    credit: "Guillaume Speurt from Vilnius, Lithuania",
  },
  {
    qid: "Q118436005",
    name: "Lithuanian National Drama Theatre",
    description: "theatre building in Vilnius, Lithuania",
    longitude: 25.2836,
    latitude: 54.6857,
    activity: "Theatre visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:LNDT_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "Augustas Didžgalvis",
  },
  {
    qid: "Q4400756",
    name: "Old Theatre of Vilnius",
    description: "theater in Vilnius",
    longitude: 25.27323,
    latitude: 54.68087,
    activity: "Theatre visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Rusdramis_by_Augustas_Didzgalvis.jpg",
    license: "CC BY-SA 4.0",
    credit: "BigHead",
  },
  {
    qid: "Q20503755",
    name: "Vilnius Puppet Theatre Lėlė",
    description: "Lithuanian puppet company",
    longitude: 25.286604,
    latitude: 54.676805,
    activity: "Theatre visit",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Vilnius_puppets_theater_(8123218501).jpg",
    license: "CC BY-SA 2.0",
    credit: "Guillaume Speurt from Vilnius, Lithuania",
  },
  {
    qid: "Q4314885",
    name: "Lithuanian National Philharmonic Society",
    description: "philharmonic society in Vilnius",
    longitude: 25.288057013879733,
    latitude: 54.67633462051932,
    activity: "Live performance",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Lietuvos_nacionaline_filharmonija.JPG",
    license: "Public domain",
    credit: "Wikimedia Commons contributor",
  },
  {
    qid: "Q11277739",
    name: "Kalvarija Market",
    description: "market in Vilnius, Lithuania",
    longitude: 25.283,
    latitude: 54.6998,
    activity: "Market browsing",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Kalvarij%C5%B3_turgus.jpg",
    license: "CC BY-SA 2.0",
    credit: "Guillaume Speurt",
  },
  {
    qid: "Q11264737",
    name: "Halės Market",
    description: "market in Vilnius, Lithuania",
    longitude: 25.2858,
    latitude: 54.6739,
    activity: "Market browsing",
    imageSourceUrl: "https://commons.wikimedia.org/wiki/File:Hales_Market_-_panoramio.jpg",
    license: "CC BY 3.0",
    credit: "holmsius",
  },
];

const traitsByCategory: Record<DiscoveryCategory, DiscoveryTrait[]> = {
  art: ["art-led", "local", "unexpected"],
  architecture: ["architectural", "historic", "atmospheric"],
  culture: ["historic", "local", "unexpected"],
  food: ["food-led", "social", "local"],
  history: ["historic", "atmospheric", "quiet"],
  nature: ["outdoor", "quiet", "active"],
  viewpoint: ["outdoor", "active", "unexpected"],
  walk: ["outdoor", "active", "local"],
};

function categoryFor(activity: Phase2TActivityLabel): DiscoveryCategory {
  if (activity === "Art museum" || activity === "Art centre" || activity === "Public art") {
    return "art";
  }
  if (activity === "History museum" || activity === "Memorial visit") return "history";
  if (
    activity === "Architecture visit" ||
    activity === "Library visit" ||
    activity === "Observatory visit" ||
    activity === "Sacred architecture"
  ) {
    return "architecture";
  }
  if (activity === "Market browsing" || activity === "Restaurant visit") return "food";
  if (
    activity === "Park walk" ||
    activity === "Lake visit" ||
    activity === "Botanical garden" ||
    activity === "Nature viewpoint"
  ) {
    return "nature";
  }
  if (activity === "City viewpoint" || activity === "Hill walk") return "viewpoint";
  if (activity === "Bridge walk" || activity === "Sculpture walk") return "walk";
  return "culture";
}

function areaFor(longitude: number, latitude: number): string {
  if (
    longitude >= 25.278 &&
    longitude <= 25.305 &&
    latitude >= 54.674 &&
    latitude <= 54.6915
  ) {
    return "Old Town";
  }
  if (latitude < 54.674) return "South Vilnius";
  if (longitude < 25.25) return "West Vilnius";
  if (longitude > 25.33) return "East Vilnius";
  if (latitude > 54.71) return "North Vilnius";
  if (longitude > 25.297) return "East-central Vilnius";
  return "Central Vilnius";
}

function slugFor(name: string, qid: string): string {
  const stem = name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return `${stem}-${qid.toLowerCase()}`;
}

function editorialReason(activity: Phase2TActivityLabel, area: string): string {
  const reasons: Record<Phase2TActivityLabel, string> = {
    "Architecture visit": `Choose this for a closer look at how ${area} was shaped, one facade and detail at a time.`,
    "Art centre": `Go when you want contemporary work to change the pace of an hour in ${area}.`,
    "Art museum": `Make this the anchor for an unhurried, art-led afternoon in ${area}.`,
    "Botanical garden": `Trade city noise for a slower walk through a living collection in ${area}.`,
    "Bridge walk": `Use this crossing to see ${area} at walking pace instead of simply passing through.`,
    "City square": `Pause here when you want to watch the everyday rhythm of ${area}.`,
    "City viewpoint": `Go for the wider view and a clearer sense of how ${area} fits together.`,
    "Hill walk": `Take the climb when the walk matters as much as the view over Vilnius.`,
    "History museum": `Choose this when you want the story behind ${area}, not only its surface.`,
    "Library visit": `Step inside for a quieter, more local pause in the middle of ${area}.`,
    "Lake visit": `Leave the street grid behind for the lake landscape in ${area}; check shore access before visiting.`,
    "Live performance": `Let a live programme give the evening in ${area} a clear destination.`,
    "Market browsing": `Come hungry for the everyday movement, stalls, and local rhythm of ${area}.`,
    "Memorial visit": `Slow down here to understand a difficult part of the history held by ${area}.`,
    "Museum visit": `Give this museum enough time to become the main event of a visit to ${area}.`,
    "Nature viewpoint": `Follow the landscape to a viewpoint that puts distance between you and the street.`,
    "Observatory visit": `Look up from a historic observatory and see ${area} from a different scale.`,
    "Park walk": `Take the long way through ${area} when the day needs more green and less hurry.`,
    "Public art": `Make a small detour for public art woven directly into the streets of ${area}.`,
    "Restaurant visit": `Come for a kitchen with a point of view, then give the meal enough time to become part of ${area}.`,
    "Sacred architecture": `Step inside for the architecture and atmosphere of ${area}; check visiting access first.`,
    "Sculpture walk": `Turn an ordinary walk through ${area} into a trail of outdoor art.`,
    "Sports venue": `Give a game or programme in ${area} a place in the day; confirm visitor access first.`,
    "Theatre visit": `Build an evening in ${area} around a performance rather than another generic night out.`,
    "Transport museum": `Follow the machines and systems that once kept ${area}, and the wider city, moving.`,
  };
  return reasons[activity];
}

function lensAffinityFor(category: DiscoveryCategory): Partial<Record<LensId, number>> {
  return {
    culture: category === "art" || category === "culture" ? 0.88 : 0.5,
    quiet: category === "nature" || category === "history" ? 0.84 : 0.46,
    outside:
      category === "nature" || category === "walk" || category === "viewpoint" ? 0.9 : 0.38,
    strange: category === "art" || category === "architecture" ? 0.78 : 0.48,
    active:
      category === "walk" || category === "nature" || category === "viewpoint" ? 0.86 : 0.4,
    tonight: category === "culture" || category === "food" ? 0.76 : 0.34,
    surprise: 0.66,
    "for-you": 0.7,
  };
}

function fromRaw(raw: RawReviewPlace, index: number): Phase2TReviewPlace {
  const category = categoryFor(raw.activity);
  const neighborhood = areaFor(raw.longitude, raw.latitude);
  const sourceUrl = `https://www.wikidata.org/wiki/${raw.qid}`;
  const media: DiscoveryMedia = {
    src: `/images/phase2t-vilnius/${raw.qid.toLowerCase()}.jpg`,
    alt: `${raw.name} in Vilnius`,
    credit: `${raw.credit} / Wikimedia Commons`,
    sourceUrl: raw.imageSourceUrl,
    license: raw.license,
    exactPlace: true,
  };

  return {
    id: `v2t-${raw.qid.toLowerCase()}`,
    slug: slugFor(raw.name, raw.qid),
    name: raw.name,
    activityLabel: raw.activity,
    category,
    neighborhood,
    location: { longitude: raw.longitude, latitude: raw.latitude },
    officialAddress: `${raw.latitude.toFixed(5)} N, ${raw.longitude.toFixed(5)} E`,
    verificationStatus: "verified",
    coordinateSource: `Wikidata ${raw.qid} P625`,
    sourceUrl,
    secondarySourceUrl: raw.imageSourceUrl,
    verifiedAt: raw.observedAt ?? "2026-09-12",
    editorialSentence: editorialReason(raw.activity, neighborhood),
    traits: [...traitsByCategory[category]],
    provenanceType: "curated-development-seed",
    provenanceNote:
      "Phase 2T review-only Wikidata and Wikimedia Commons evidence; verify before production.",
    priceContext: "verify",
    timeContext:
      raw.activity === "Theatre visit" ||
      raw.activity === "Live performance" ||
      raw.activity === "Sports venue"
        ? "scheduled"
        : raw.activity === "Park walk" ||
            raw.activity === "Lake visit" ||
            raw.activity === "Hill walk" ||
            raw.activity === "Nature viewpoint"
          ? "daylight"
          : "anytime",
    communityFlag: false,
    image: {
      kind: "art-direction-placeholder",
      alt: `${raw.name} review record`,
      rightsStatus: "purpose-built-placeholder",
      focalPoint: { xPercent: 50, yPercent: 50 },
    },
    media,
    moderationState: "development-only",
    publicationState: "draft",
    mockRankingEvidence: {
      kind: "development-only-mock-ranking",
      baseRelevance: 0.62 + (index % 7) * 0.025,
      lensAffinity: lensAffinityFor(category),
      demoTravelMinutes: 8 + (index % 19),
    },
    contentEvidence: {
      identitySourceUrl: sourceUrl,
      coordinateSourceUrl: sourceUrl,
      imageSourceUrl: raw.imageSourceUrl,
      sourceStatus: "source-linked",
      imageStatus: "exact-place",
      licenseStatus: "free-license-recorded",
      researchBasis: "wikidata-p18",
    },
  };
}

function canonicalReviewPlace(
  slug: string,
  activityLabel: Phase2TActivityLabel,
  mediaOverride?: DiscoveryMedia,
): Phase2TReviewPlace {
  const source = verifiedVilniusDiscoveries.find((place) => place.slug === slug);
  if (!source) throw new Error(`Missing audited canonical place: ${slug}`);
  const media = mediaOverride ?? getDiscoveryMedia(source);
  if (!media.exactPlace) throw new Error(`Missing exact Phase 2T media: ${slug}`);

  return {
    ...source,
    activityLabel,
    media,
    editorialSentence: editorialReason(activityLabel, source.neighborhood),
    contentEvidence: {
      identitySourceUrl: source.sourceUrl,
      coordinateSourceUrl: source.secondarySourceUrl,
      imageSourceUrl: media.sourceUrl,
      sourceStatus: "source-linked",
      imageStatus: "exact-place",
      licenseStatus: "free-license-recorded",
      researchBasis: "audited-canonical",
    },
  };
}

const canonicalAdditions: Phase2TReviewPlace[] = [
  canonicalReviewPlace("bastion-of-vilnius-defensive-wall", "History museum"),
  canonicalReviewPlace("uzupis-art-incubator", "Art centre"),
  canonicalReviewPlace("kairenai-botanical-garden", "Botanical garden", {
    src: "/images/phase2t-vilnius/vno-025.jpg",
    alt: "Japanese garden at Vilnius University Botanical Garden in Kairėnai",
    credit: "Mindaur / Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:VU_Botanical_Garden_Kairenai_Japanese_park_20190621.jpg",
    license: "CC BY-SA 4.0",
    exactPlace: true,
    objectPosition: "50% 54%",
  }),
];

function curatedRestaurant({
  id,
  slug,
  name,
  address,
  longitude,
  latitude,
  editorialSentence,
  sourceUrl,
  coordinateSourceUrl,
  imageSrc,
  imageSourceUrl,
  imageAlt,
  imageCredit,
  imageLicense,
}: {
  id: string;
  slug: string;
  name: string;
  address: string;
  longitude: number;
  latitude: number;
  editorialSentence: string;
  sourceUrl: string;
  coordinateSourceUrl: string;
  imageSrc: string;
  imageSourceUrl: string;
  imageAlt: string;
  imageCredit: string;
  imageLicense: string;
}): Phase2TReviewPlace {
  return {
    id,
    slug,
    name,
    activityLabel: "Restaurant visit",
    category: "food",
    neighborhood: "Old Town",
    location: { longitude, latitude },
    officialAddress: address,
    verificationStatus: "verified",
    coordinateSource: "OpenStreetMap address building",
    sourceUrl,
    secondarySourceUrl: imageSourceUrl,
    verifiedAt: "2026-09-23",
    editorialSentence,
    traits: ["food-led", "local", "atmospheric", "unexpected"],
    provenanceType: "curated-development-seed",
    provenanceNote:
      "Official Vilnius tourism identity and address; OpenStreetMap coordinates; freely licensed exact-place image.",
    priceContext: "verify",
    timeContext: "scheduled",
    communityFlag: false,
    image: {
      kind: "art-direction-placeholder",
      alt: imageAlt,
      rightsStatus: "purpose-built-placeholder",
      focalPoint: { xPercent: 50, yPercent: 50 },
    },
    media: {
      src: imageSrc,
      alt: imageAlt,
      credit: imageCredit,
      sourceUrl: imageSourceUrl,
      license: imageLicense,
      exactPlace: true,
    },
    moderationState: "development-only",
    publicationState: "draft",
    mockRankingEvidence: {
      kind: "development-only-mock-ranking",
      baseRelevance: 0.88,
      lensAffinity: { tonight: 0.92, culture: 0.72, surprise: 0.78, "for-you": 0.86 },
      demoTravelMinutes: 11,
    },
    contentEvidence: {
      identitySourceUrl: sourceUrl,
      coordinateSourceUrl,
      imageSourceUrl,
      sourceStatus: "source-linked",
      imageStatus: "exact-place",
      licenseStatus: "free-license-recorded",
      researchBasis: "source-curated",
    },
  };
}

const editorialFoodPlaces: Phase2TReviewPlace[] = [
  curatedRestaurant({
    id: "v2-food-dziaugsmas",
    slug: "dziaugsmas",
    name: "Džiaugsmas",
    address: "Vilniaus g. 28, Vilnius",
    longitude: 25.2802899,
    latitude: 54.6826561,
    editorialSentence:
      "A contemporary Lithuanian kitchen where local micro-seasons and fermentation turn a meal into a precise reading of the city now.",
    sourceUrl: "https://www.govilnius.lt/visit-vilnius/gastronomy/delicious-vilnius",
    coordinateSourceUrl: "https://www.openstreetmap.org/way/61429651",
    imageSrc: "/images/phase2t-vilnius/dziaugsmas-halibut.jpg",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:D%C5%BEiaugsmas,_4_July_2025,_halibut.jpg",
    imageAlt: "A halibut dish served at Džiaugsmas restaurant in Vilnius in July 2025",
    imageCredit: "Bdx / Wikimedia Commons",
    imageLicense: "CC0 1.0",
  }),
  curatedRestaurant({
    id: "v2-food-lokys",
    slug: "lokys-restaurant",
    name: "Lokys",
    address: "Stiklių g. 8, Vilnius",
    longitude: 25.2862788,
    latitude: 54.679761,
    editorialSentence:
      "A cellar-like Old Town address built around historic Lithuanian food stories rather than another interchangeable centre-city menu.",
    sourceUrl:
      "https://www.govilnius.lt/aplankykite/ekskursijos/lokys-lietuvisko-maisto-ir-gerimu-degustacijos",
    coordinateSourceUrl: "https://www.openstreetmap.org/way/40090840",
    imageSrc: "/images/phase2t-vilnius/lokys-restaurant.jpg",
    imageSourceUrl:
      "https://commons.wikimedia.org/wiki/File:Restoranas_LOKYS_(9834981056).jpg",
    imageAlt: "The entrance of Lokys restaurant on Stiklių Street in Vilnius",
    imageCredit: "Bernt Rostad / Wikimedia Commons",
    imageLicense: "CC BY 2.0",
  }),
];

export const phase2TReviewPlaces: Phase2TReviewPlace[] = [
  ...editorialFoodPlaces,
  ...rawReviewPlaces.map(fromRaw),
  ...canonicalAdditions,
  ...additionalReviewPlaces.map((place, index) =>
    fromRaw(place, rawReviewPlaces.length + index),
  ),
];

export const phase2TReviewStats = {
  total: phase2TReviewPlaces.length,
  exactPhotos: phase2TReviewPlaces.filter((place) => place.media?.exactPlace).length,
  sourceLinked: phase2TReviewPlaces.filter(
    (place) => place.contentEvidence.sourceStatus === "source-linked",
  ).length,
  activityLabeled: phase2TReviewPlaces.filter((place) => place.activityLabel.length > 0)
    .length,
  uniqueIdentities: new Set(phase2TReviewPlaces.map((place) => place.id)).size,
  uniqueImages: new Set(
    phase2TReviewPlaces.map((place) => place.contentEvidence.imageSourceUrl),
  ).size,
} as const;

export function findPhase2TPlace(slug: string): Phase2TReviewPlace | undefined {
  return phase2TReviewPlaces.find((place) => place.slug === slug);
}
