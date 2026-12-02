import { supabase } from "@/lib/supabase";

export interface SectorConfig {
  id: string;
  label: string;
  emoji: string;
  postalCodes: string[];
  communes: string[];
}

export const SECTORS: SectorConfig[] = [
  {
    id: "littoral",
    label: "Littoral & Baie de Somme",
    emoji: "🌊",
    postalCodes: [
      "80120", // Rue, Fort-Mahon-Plage, Quend, Favières, Villers-sur-Authie
      "80230", // Saint-Valery-sur-Somme, Brutelles, Lanchères, Pendé
      "80350", // Mers-les-Bains
      "80410", // Cayeux-sur-Mer
      "80460", // Ault, Friaucourt, Woignarue
      "80550", // Le Crotoy
      "80860", // Noyelles-sur-Mer, Ponthoile, Nouvion
      "80880", // Saint-Quentin-la-Motte-Croix-au-Bailly
    ],
    communes: [
      "Mers-les-Bains",
      "Saint-Quentin-la-Motte-Croix-au-Bailly",
      "Ault",
      "Rue",
      "Cayeux-sur-Mer",
      "Saint-Valery-sur-Somme",
      "Fort-Mahon-Plage",
      "Quend",
      "Le Crotoy",
      "Noyelles-sur-Mer",
    ],
  },
  {
    id: "ponthieu-vimeu",
    label: "Abbeville, Ponthieu-Vimeu & Nord",
    emoji: "🌾",
    postalCodes: [
      "80100", // Abbeville
      "80130", // Friville-Escarbotin, Béthencourt-sur-Mer, Tully
      "80132", // Buigny-Saint-Maclou, Caours, Drucat, Grand-Laviers, Huchenneville, Mareuil-Caubert, Neufmoulin, Vauchelles-les-Quesnoy
      "80135", // Saint-Riquier, Millencourt-en-Ponthieu, Oneux
      "80140", // Oisemont, Forceville-en-Vimeu, Saint-Maxent, Senarpont, Mouflières
      "80150", // Crécy-en-Ponthieu, Fontaine-sur-Maye, Machiel, Machy, Vitz-sur-Authie
      "80210", // Feuquières-en-Vimeu, Acheux-en-Vimeu, Chépy, Franleu, Mons-Boubert, Tours-en-Vimeu, Valines
      "80220", // Gamaches, Bouillancourt-en-Séry, Maisnières, Tilloy-Floriville
      "80270", // Airaines, Allery, Bettencourt-Rivière, Laleu, Métigny, Quesnoy-sur-Airaines
      "80370", // Bernaville, Candas, Gorges, Maizicourt, Prouville
      "80490", // Hallencourt, Bailleul, Citerne, Doudelainville, Frucourt, Huppy, Limeux, Liercourt, Sorel-en-Vimeu
      "80510", // Long, Cocquerel, Fontaine-sur-Somme, Pont-Remy
      "80520", // Woincourt, Dargnies, Embreville, Méneslies, Yzengremer
      "80570", // Dargnies, Embreville
      "80580", // Épagne-Épagnette, Eaucourt-sur-Somme, Bray-lès-Mareuil, Erondelle
      "80600", // Doullens, Authieule, Beauquesne, Beauval, Bouquemaison, Gézaincourt, Lucheux, Terramesnil
      "80690", // Ailly-le-Haut-Clocher, Brucamps, Ergnies, Francières, Gorenflos, Longvillers
      "80750", // Candas
      "80770", // Beauchamps
      "80870", // Moyenneville, Béhen, Tœufles
      "80960", // Saint-Blimont
    ],
    communes: [
      "Abbeville",
      "Gamaches",
      "Saint-Riquier",
      "Crécy-en-Ponthieu",
      "Doullens",
      "Long",
      "Maisnières",
      "Vitz-sur-Authie",
      "Friville-Escarbotin",
      "Feuquières-en-Vimeu",
      "Airaines",
      "Hallencourt",
      "Oisemont",
      "Ailly-le-Haut-Clocher",
      "Bernaville",
      "Beauval",
      "Beauquesne",
      "Pont-Remy",
    ],
  },
  {
    id: "val-de-nievre",
    label: "Val de Nièvre",
    emoji: "🏞️",
    postalCodes: [
      "80310", // Hangest-sur-Somme, Bourdon, Yzeux, Belloy-sur-Somme, La Chaussée-Tirancourt, Picquigny, Crouy-Saint-Pierre
      "80420", // Flixecourt, Ville-le-Marclet
      "80610", // Bettencourt-Saint-Ouen, Saint-Ouen
      "80620", // Domart-en-Ponthieu, Berteaucourt-les-Dames, Saint-Léger-lès-Domart, Franqueville, Lanches-Saint-Hilaire
      "80650", // Vignacourt
      "80670", // Canaples, Halloy-lès-Pernois, Pernois, Havernas, Bonneville, Fieffes-Montrelet
      "80830", // L'Étoile, Bouchon, Condé-Folie
    ],
    communes: [
      "Flixecourt",
      "Vignacourt",
      "Berteaucourt-les-Dames",
      "Bettencourt-Saint-Ouen",
      "Saint-Ouen",
      "Canaples",
      "Halloy-lès-Pernois",
      "Pernois",
      "Saint-Léger-lès-Domart",
      "Domart-en-Ponthieu",
      "Ville-le-Marclet",
      "L'Étoile",
      "Bouchon",
      "Condé-Folie",
      "Hangest-sur-Somme",
      "Bourdon",
      "Yzeux",
      "Picquigny",
      "La Chaussée-Tirancourt",
      "Crouy-Saint-Pierre",
    ],
  },
  {
    id: "amienois",
    label: "Amiens & Vallée de la Somme",
    emoji: "🌿",
    postalCodes: [
      "80000", "80080", "80090", // Amiens
      "80260", // Poulainville, Allonville, Bertangles, Cardonnette, Coisy, Flesselles, Mirvaux, Molliens-au-Bois, Montonvillers, Naours, Pierregot, Rainneville, Rubempré, Saint-Gratien, Talmas, Villers-Bocage
      "80330", // Longueau, Cagny
      "80440", // Boves, Blangy-Tronville, Cottenchy, Dommartin, Fouencamps, Glisy, Hailles, Sains-en-Amiénois, Thézy-Glimont
      "80450", // Camon, Lamotte-Brebière
      "80470", // Ailly-sur-Somme, Argœuves, Breilly, Dreuil-lès-Amiens, Ferrières, Saint-Sauveur, Saveuse
      "80480", // Salouël, Bacouel-sur-Selle, Dury, Pont-de-Metz, Saleux, Vers-sur-Selle
      "80560", // Acheux-en-Amiénois, Authie, Bayencourt, Bertrancourt, Bus-lès-Artois, Coigneux, Colincamps, Courcelles-au-Bois, Englebelmer, Forceville, Harponville, Hédauville, Léalvillers, Louvencourt, Mailly-Maillet, Marieux, Puchevillers, Raincheval, Saint-Léger-lès-Authie, Toutencourt, Varennes, Vauchelles-lès-Authie
      "80680", // Sains-en-Amiénois, Estrées-sur-Noye, Grattepanche, Hébécourt, Rumigny, Saint-Fuscien
      "80800", // Corbie, Aubigny, Bonnay, Daours, Fouilloy, Franvillers, Hamelet, Heilly, Lahoussoye, Lamotte-Warfusée, Marcelcave, Méricourt-l'Abbé, Ribemont-sur-Ancre, Sailly-Laurette, Sailly-le-Sec, Treux, Vaire-sous-Corbie, Vaux-sur-Somme, Vecquemont, Villers-Bretonneux
    ],
    communes: [
      "Amiens",
      "Ailly-sur-Somme",
      "Argœuves",
      "Corbie",
      "Camon",
      "Longueau",
      "Rivery",
      "Salouël",
      "Dury",
      "Boves",
      "Glisy",
      "Villers-Bretonneux",
      "Villers-Bocage",
      "Naours",
      "Poulainville",
      "Sains-en-Amiénois",
      "Saint-Fuscien",
      "Pont-de-Metz",
      "Saleux",
    ],
  },
  {
    id: "sud-somme",
    label: "Sud de la Somme",
    emoji: "🌳",
    postalCodes: [
      "80110", // Moreuil, Berteaucourt-lès-Thennes, Aubercourt, Demuin, Hangard, Ignaucourt, Mézières-en-Santerre, Thennes
      "80160", // Conty, Essertaux, Flers-sur-Noye, Fransures, Lœuilly, Nampty, Ô-de-Selle, Plachy-Buyon, Prouzel
      "80250", // Ailly-sur-Noye, Chaussoy-Epagny, Louvrechy, Mailly-Raineval, Quiry-le-Sec, Sourdon
      "80290", // Poix-de-Picardie, Croixrault, Éplessier, Famechon, Moyencourt-lès-Poix
      "80500", // Montdidier, Assainvillers, Ayencourt, Becquigny, Bouillancourt-la-Bataille, Boussicourt, Cantigny, Courtemanche, Davenescourt, Erches, Ételfay, Faverolles, Fescamps, Fignières, Fontaine-sous-Montdidier, Gratibus, Grivillers, Guerbigny, Hargicourt, Laboissière-en-Santerre, Lignières, Malpart, Marestmontiers, Marquivillers, Mesnil-Saint-Georges, Piennes-Onvillers, Remaugies, Rollot, Rubescourt, Villers-Tournelle, Warsy
      "80540", // Molliens-Dreuil, Bovelles, Briquemesnil-Floxicourt, Camps-en-Amiénois, Cavillon, Clairy-Saulchoix, Creuse, Fluy, Guignemicourt, Oissy, Pissy, Revelles, Riencourt, Saisseval, Seux
      "80640", // Hornoy-le-Bourg, Aumont, Beaucamps-le-Jeune, Beaucamps-le-Vieux, Brocourt, Lafresguimont-Saint-Martin, Liomer, Méricourt-en-Vimeu, Saint-Germain-sur-Bresle
      "80710", // Quevauvillers, Courcelles-sous-Moyencourt, Fresnoy-au-Val
    ],
    communes: [
      "Conty",
      "Poix-de-Picardie",
      "Ailly-sur-Noye",
      "Moreuil",
      "Montdidier",
      "Hornoy-le-Bourg",
      "Quevauvillers",
      "Molliens-Dreuil",
      "Cavillon",
      "Lœuilly",
      "Ô-de-Selle",
      "Plachy-Buyon",
      "Prouzel",
      "Essertaux",
      "Beaucamps-le-Vieux",
    ],
  },
  {
    id: "santerre-haute-somme",
    label: "Santerre & Haute-Somme",
    emoji: "🌻",
    postalCodes: [
      "80170", // Rosières-en-Santerre, Bayonvillers, Beaufort-en-Santerre, Caix, Chilly, Folies, Fouquescourt, Fransart, Guillaucourt, Hallu, Harbonnières, Maucourt, Méharicourt, Punchy, Rouvroy-en-Santerre, Vrély, Warvillers, Wiencourt-l'Équipée
      "80190", // Nesle, Béthencourt-sur-Somme, Billancourt, Breuil, Cizancourt, Épénancourt, Falvy, Languevoisin-Quiquery, Licourt, Mesnil-Saint-Nicaise, Morchain, Moyencourt, Offoy, Pargny, Potte, Quiquery, Rouy-le-Grand, Rouy-le-Petit, Saint-Christ-Briost, Voyennes
      "80200", // Péronne, Allaines, Barleux, Biaches, Bouvincourt-en-Vermandois, Brie, Buire-Courcelles, Bussu, Cartigny, Cléry-sur-Somme, Doingt, Estrées-Deniécourt, Feuillères, Flaucourt, Hancourt, Herbécourt, Mesnil-Bruntel, Mons-en-Chaussée, Poeuilly, Tincourt-Boucly, Villers-Carbonnel, Vraignes-en-Vermandois
      "80240", // Roisel, Bernes, Driencourt, Épehy, Guyencourt-Saulcourt, Hervilly, Hesbécourt, Heudicourt, Liéramont, Longavesnes, Marquaix, Pœuilly, Ronssoy, Sorel, Templeux-la-Fosse, Templeux-le-Guérard, Villers-Faucon
      "80300", // Albert, Aveluy, Bazentin, Bécordel-Bécourt, Bouzincourt, Buire-sur-l'Ancre, Carnoy-Mametz, Contalmaison, Courcelette, Dernancourt, Fricourt, Grandcourt, Irles, Laviéville, Méaulte, Mesnil-Martinsart, Millencourt, Miraumont, Ovillers-la-Boisselle, Pozières, Pys, Senlis-le-Sec, Thiepval, Ville-sur-Ancre
      "80320", // Chaulnes, Ablaincourt-Pressoir, Berny-en-Santerre, Fresnes-Mazancourt, Hyencourt-le-Grand, Lihons, Marchélepot-Misery, Omiécourt, Pertain, Puzeaux, Vermandovillers
      "80340", // Bray-sur-Somme, Cappy, Chuignes, Chuignolles, Éclusier-Vaux, Étinehem-Méricourt, Fontaine-lès-Cappy, Frise, La Neuville-lès-Bray, Morcourt, Proyart, Suzanne
      "80360", // Combles, Bouchavesnes-Bergen, Cléry-sur-Somme, Curlu, Équancourt, Fins, Flers, Ginchy, Gueudecourt, Guillemont, Hardecourt-aux-Bois, Hem-Monacu, Lesbœufs, Longueval, Maricourt, Maurepas, Moislains, Montauban-de-Picardie, Rancourt, Sailly-Saillisel
      "80400", // Ham, Athies, Brouchy, Croix-Moligneaux, Douilly, Ennemain, Eppeville, Esmery-Hallon, Hombleux, Matigny, Monchy-Lagache, Muille-Villette, Quivières, Sancourt, Ugny-l'Équipée, Villecourt, Y
      "80700", // Roye, Andechy, Armancourt, Balâtre, Beuvraignes, Biarre, Carrépuis, Champien, Crémery, Cressy-Omencourt, Damery, Dancourt-Popincourt, L'Échelle-Saint-Aurin, Ercheu, Étalon, Fonches-Fonchette, Fresnoy-lès-Roye, Goyencourt, Gruny, Hattencourt, Herly, Laucourt, Liancourt-Fosse, Marché-Allouarde, Moyencourt, Parvillers-le-Quesnoy, Rethonvillers, Roiglise, Saint-Mard, Tilloloy, Verpillières, Villers-lès-Roye
      "80740", // Épehy, Ronssoy
      "80910", // Arvillers, Bouchoir, Erches, Folies, Hangest-en-Santerre, Le Quesnel
    ],
    communes: [
      "Péronne",
      "Bray-sur-Somme",
      "Ham",
      "Nesle",
      "Albert",
      "Roye",
      "Rosières-en-Santerre",
      "Chaulnes",
      "Hangest-en-Santerre",
      "Arvillers",
      "Harbonnières",
      "Combles",
      "Roisel",
      "Épehy",
    ],
  },
];

export function normalizeCommune(name: string): string {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’-]/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

export function createEmptySectorGroups<T>(): Record<string, T[]> {
  const groups: Record<string, T[]> = { autres: [] };
  for (const s of SECTORS) {
    groups[s.id] = [];
  }
  return groups;
}

export function classifySector(
  communeName: string,
  postalCode?: string | null,
  dynamicMap?: Record<string, string>
): string {
  const norm = normalizeCommune(communeName);

  // 1. Dictionnaire dynamique alimenté depuis la base Supabase
  if (dynamicMap && norm && dynamicMap[norm]) {
    return dynamicMap[norm];
  }

  // 2. Correspondance directe sur les listes de communes de référence
  for (const sector of SECTORS) {
    if (sector.communes.some((c) => normalizeCommune(c) === norm)) {
      return sector.id;
    }
  }

  // 3. Correspondance dynamique par code postal (couvre l'ensemble des 772 communes du 80)
  const cleanCp = String(postalCode || "").trim();
  if (cleanCp) {
    for (const sector of SECTORS) {
      if (sector.postalCodes.includes(cleanCp)) {
        return sector.id;
      }
    }
  }

  return "autres";
}

export async function fetchDynamicCommuneSectorMap(): Promise<
  Record<string, string>
> {
  const { data, error } = await supabase.from("communes").select("*");

  if (error || !data) return {};

  const map: Record<string, string> = {};
  for (const row of data as Array<Record<string, unknown>>) {
    const rawName = String(
      row.name ?? row.commune_name ?? row.nom ?? ""
    ).trim();
    const rawCp = String(
      row.postal_code ?? row.code_postal ?? row.cp ?? ""
    ).trim();

    if (!rawName) continue;
    const norm = normalizeCommune(rawName);
    map[norm] = classifySector(rawName, rawCp);
  }
  return map;
}
