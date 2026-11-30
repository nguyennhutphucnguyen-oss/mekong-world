import africa from "@/assets/africa-landscape.jpg.asset.json";
import northAmerica from "@/assets/north-america-landscape.jpg.asset.json";
import southAmerica from "@/assets/south-america-landscape.jpg.asset.json";
import oceania from "@/assets/oceania-landscape.jpg.asset.json";
import antarctica from "@/assets/antarctica-landscape.jpg.asset.json";
import { HOME_LANDMARKS } from "./home-landmarks";
export const CONTINENT_PHOTOS = {
 Africa:{url:africa.url,label:"Mole National Park, Ghana",title:"Savanna landscape, Northern region, Ghana.jpg",author:"Stig Nygaard",source:"https://commons.wikimedia.org/wiki/File:Savanna_landscape,_Northern_region,_Ghana.jpg",license:"CC BY 2.0",licenseUrl:"https://creativecommons.org/licenses/by/2.0/"},
 Asia:HOME_LANDMARKS[0],
 Europe:HOME_LANDMARKS[3],
 "North America":{url:northAmerica.url,label:"Grand Canyon, Arizona",title:"Grand Canyon Afternoon Blue Sky.jpg",author:"MichaelKirsh",source:"https://commons.wikimedia.org/wiki/File:Grand_Canyon_Afternoon_Blue_Sky.jpg",license:"CC BY-SA 3.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/3.0/"},
 "South America":{url:southAmerica.url,label:"Patagonia",title:"Sunset Patagonia (166619183).jpeg",author:"Andres M Gomez",source:"https://commons.wikimedia.org/wiki/File:Sunset_Patagonia_(166619183).jpeg",license:"CC BY 3.0",licenseUrl:"https://creativecommons.org/licenses/by/3.0/"},
 Oceania:{url:oceania.url,label:"Great Barrier Reef, Australia",title:"Great Barrier Reef (aerial view).JPG",author:"Nerdge",source:"https://commons.wikimedia.org/wiki/File:Great_Barrier_Reef_(aerial_view).JPG",license:"Public domain",licenseUrl:"https://commons.wikimedia.org/wiki/File:Great_Barrier_Reef_(aerial_view).JPG#Licensing"},
 Antarctica:{url:antarctica.url,label:"Antarctica",title:"Antarctica landscape - Flickr - szeke (1).jpg",author:"Pedro Szekely",source:"https://commons.wikimedia.org/wiki/File:Antarctica_landscape_-_Flickr_-_szeke_(1).jpg",license:"CC BY-SA 2.0",licenseUrl:"https://creativecommons.org/licenses/by-sa/2.0/"},
} as const;