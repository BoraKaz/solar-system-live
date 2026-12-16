// UI translations for Solar System Live. English is the default and the fallback.
// Languages: English, Russian, Hebrew (right-to-left), Spanish, German, French.

export type Lang = "en" | "ru" | "he" | "es" | "de" | "fr";
export type LangPref = "auto" | Lang;
export const LANGS: Lang[] = ["en", "ru", "he", "es", "de", "fr"];
/** Each language's own name, shown in the language selector. */
export const LANG_NATIVE: Record<Lang, string> = { en: "English", ru: "Русский", he: "עברית", es: "Español", de: "Deutsch", fr: "Français" };
export const isRtl = (l: Lang) => l === "he";

export function readLangPref(): LangPref {
  try {
    const v = localStorage.getItem("ssl_lang");
    if (v === "auto" || (v && (LANGS as string[]).includes(v))) return v as LangPref;
  } catch { /* ignore */ }
  return "en";
}
export function deviceLang(): Lang {
  try {
    const list = [navigator.language, ...((navigator.languages as readonly string[] | undefined) || [])].filter(Boolean);
    for (const l of list) {
      const code = String(l).toLowerCase().split(/[-_]/)[0];
      if (code === "iw") return "he"; // old code for Hebrew
      if ((LANGS as string[]).includes(code)) return code as Lang;
      break; // only the primary device language decides; otherwise English
    }
  } catch { /* ignore */ }
  return "en";
}
export const resolveLang = (pref: LangPref): Lang => (pref === "auto" ? deviceLang() : pref);

type Row = [string, string, string, string, string, string]; // en, ru, he, es, de, fr
const T: Record<string, Row> = {
  // Top bar and toolbar
  search: ["Search", "Поиск", "חיפוש", "Buscar", "Suche", "Recherche"],
  searchAndBrowse: ["Search and browse", "Поиск и обзор", "חיפוש ועיון", "Buscar y explorar", "Suchen und durchsuchen", "Rechercher et parcourir"],
  display: ["Display", "Отображение", "תצוגה", "Visualización", "Anzeige", "Affichage"],
  displayOptions: ["Display options", "Параметры отображения", "אפשרויות תצוגה", "Opciones de visualización", "Anzeigeoptionen", "Options d'affichage"],
  resetView: ["Reset view", "Сбросить вид", "איפוס התצוגה", "Restablecer vista", "Ansicht zurücksetzen", "Réinitialiser la vue"],
  skyView: ["Sky View", "Вид неба", "מבט שמיים", "Vista del cielo", "Himmelsansicht", "Vue du ciel"],
  exitSkyView: ["Exit Sky View", "Выйти из вида неба", "יציאה ממבט שמיים", "Salir de la vista del cielo", "Himmelsansicht verlassen", "Quitter la vue du ciel"],
  about: ["About", "О приложении", "אודות", "Acerca de", "Über", "À propos"],
  outsideRange: ["outside 1800–2050, less reliable", "вне 1800–2050, менее точно", "מחוץ לטווח 1800–2050, פחות מדויק", "fuera de 1800–2050, menos fiable", "außerhalb 1800–2050, weniger genau", "hors de 1800–2050, moins fiable"],
  outsideRangeLong: ["outside 1800–2050, positions less reliable", "вне 1800–2050, положения менее точны", "מחוץ לטווח 1800–2050, המיקומים פחות מדויקים", "fuera de 1800–2050, posiciones menos fiables", "außerhalb 1800–2050, Positionen weniger genau", "hors de 1800–2050, positions moins fiables"],
  webglFail: ["This view needs WebGL, which is turned off or unavailable in this browser. Try another browser or enable hardware acceleration.", "Для этого вида нужен WebGL, который отключён или недоступен в этом браузере. Попробуйте другой браузер или включите аппаратное ускорение.", "תצוגה זו זקוקה ל-WebGL, שכבוי או לא זמין בדפדפן זה. נסו דפדפן אחר או הפעילו האצת חומרה.", "Esta vista necesita WebGL, que está desactivado o no disponible en este navegador. Prueba otro navegador o activa la aceleración por hardware.", "Diese Ansicht benötigt WebGL, das in diesem Browser deaktiviert oder nicht verfügbar ist. Versuche einen anderen Browser oder aktiviere die Hardwarebeschleunigung.", "Cette vue nécessite WebGL, qui est désactivé ou indisponible dans ce navigateur. Essayez un autre navigateur ou activez l'accélération matérielle."],

  // Time controls
  play: ["Play", "Воспроизвести", "הפעלה", "Reproducir", "Abspielen", "Lecture"],
  pause: ["Pause", "Пауза", "השהיה", "Pausa", "Pause", "Pause"],
  reverseTime: ["Reverse time", "Обратное время", "היפוך כיוון הזמן", "Invertir el tiempo", "Zeit umkehren", "Inverser le temps"],
  slower: ["Slower", "Медленнее", "לאט יותר", "Más lento", "Langsamer", "Plus lent"],
  faster: ["Faster", "Быстрее", "מהר יותר", "Más rápido", "Schneller", "Plus rapide"],
  timeSpeed: ["Time speed", "Скорость времени", "מהירות הזמן", "Velocidad del tiempo", "Zeitgeschwindigkeit", "Vitesse du temps"],
  now: ["Now", "Сейчас", "עכשיו", "Ahora", "Jetzt", "Maintenant"],
  realTime: ["Real time", "Реальное время", "זמן אמת", "Tiempo real", "Echtzeit", "Temps réel"],
  perSec: [" / sec", " / с", " / שנ׳", " / s", " / s", " / s"],
  running: ["Running", "Идёт", "פועל", "En marcha", "Läuft", "En cours"],
  paused: ["Paused", "Пауза", "מושהה", "En pausa", "Pausiert", "En pause"],
  rewinding: ["Rewinding", "Перемотка назад", "הרצה לאחור", "Retrocediendo", "Rücklauf", "Retour arrière"],
  backward: [" backward", " назад", " לאחור", " hacia atrás", " rückwärts", " en arrière"],
  unitH: ["h", "ч", "שע׳", "h", "h", "h"],
  unitD: ["d", "д", "ימ׳", "d", "d", "j"],
  unitWk: ["wk", "нед", "שב׳", "sem", "Wo", "sem"],
  unitMo: ["mo", "мес", "חו׳", "mes", "Mo", "mois"],
  unitYr: ["yr", "г", "שנ׳", "año", "J", "an"],

  // Sky View
  exit: ["Exit", "Выход", "יציאה", "Salir", "Beenden", "Quitter"],
  constellations: ["Constellations", "Созвездия", "קבוצות כוכבים", "Constelaciones", "Sternbilder", "Constellations"],
  followingPhone: ["Following phone direction", "Следит за направлением телефона", "עוקב אחר כיוון הטלפון", "Siguiendo la dirección del teléfono", "Folgt der Richtung des Telefons", "Suit la direction du téléphone"],
  dragToLook: ["Drag to look", "Проведите, чтобы осмотреться", "גררו כדי להביט סביב", "Arrastra para mirar", "Ziehen zum Umsehen", "Faites glisser pour regarder"],
  yourLocation: ["Your location", "Ваше местоположение", "המיקום שלך", "Tu ubicación", "Dein Standort", "Votre position"],
  locating: ["Locating…", "Определение…", "מאתר מיקום…", "Localizando…", "Standort wird ermittelt…", "Localisation…"],
  location: ["Location", "Местоположение", "מיקום", "Ubicación", "Standort", "Position"],
  changeLocation: ["Change location", "Изменить местоположение", "שינוי מיקום", "Cambiar ubicación", "Standort ändern", "Changer de position"],
  observerLocation: ["Observer location", "Местоположение наблюдателя", "מיקום הצופה", "Ubicación del observador", "Standort des Beobachters", "Position de l'observateur"],
  locDenied: ["Location isn't available or was denied. Enter your coordinates (defaults to Jerusalem).", "Местоположение недоступно или доступ запрещён. Введите координаты (по умолчанию Иерусалим).", "המיקום אינו זמין או שהגישה נדחתה. הזינו קואורדינטות (ברירת המחדל: ירושלים).", "La ubicación no está disponible o se denegó. Introduce tus coordenadas (por defecto, Jerusalén).", "Der Standort ist nicht verfügbar oder wurde verweigert. Gib deine Koordinaten ein (Standard: Jerusalem).", "La position n'est pas disponible ou a été refusée. Saisissez vos coordonnées (Jérusalem par défaut)."],
  locGps: ["Using your device location.", "Используется местоположение устройства.", "נעשה שימוש במיקום המכשיר.", "Se usa la ubicación de tu dispositivo.", "Der Gerätestandort wird verwendet.", "Utilisation de la position de votre appareil."],
  locEnter: ["Enter latitude and longitude in degrees (north and east positive).", "Введите широту и долготу в градусах (север и восток — положительные).", "הזינו קו רוחב וקו אורך במעלות (צפון ומזרח חיוביים).", "Introduce la latitud y la longitud en grados (norte y este positivos).", "Gib Breiten- und Längengrad in Grad ein (Nord und Ost positiv).", "Saisissez la latitude et la longitude en degrés (nord et est positifs)."],
  latitude: ["Latitude", "Широта", "קו רוחב", "Latitud", "Breitengrad", "Latitude"],
  longitude: ["Longitude", "Долгота", "קו אורך", "Longitud", "Längengrad", "Longitude"],
  useCoords: ["Use these coordinates", "Использовать эти координаты", "שימוש בקואורדינטות אלה", "Usar estas coordenadas", "Diese Koordinaten verwenden", "Utiliser ces coordonnées"],
  jerusalem: ["Jerusalem", "Иерусалим", "ירושלים", "Jerusalén", "Jerusalem", "Jérusalem"],
  useMyLocation: ["Use my location", "Моё местоположение", "שימוש במיקום שלי", "Usar mi ubicación", "Meinen Standort verwenden", "Utiliser ma position"],
  altShort: ["Alt", "Выс", "גובה", "Alt", "Höhe", "Haut."],
  azShort: ["Az", "Аз", "אזימוט", "Az", "Az", "Az"],
  compass: ["N,NE,E,SE,S,SW,W,NW", "С,СВ,В,ЮВ,Ю,ЮЗ,З,СЗ", "צ,צמ,מ,דרמ,ד,דרמע,מ,צמע", "N,NE,E,SE,S,SO,O,NO", "N,NO,O,SO,S,SW,W,NW", "N,NE,E,SE,S,SO,O,NO"],

  // Details sheet
  closeDetails: ["Close details", "Закрыть сведения", "סגירת הפרטים", "Cerrar detalles", "Details schließen", "Fermer les détails"],
  follow: ["Follow", "Следить", "מעקב", "Seguir", "Folgen", "Suivre"],
  following: ["Following", "Слежение", "במעקב", "Siguiendo", "Folgt", "Suivi"],
  focus: ["Focus", "В центр", "מיקוד", "Centrar", "Zentrieren", "Centrer"],
  earthSun: ["Earth–Sun", "Земля–Солнце", "ארץ–שמש", "Tierra–Sol", "Erde–Sonne", "Terre–Soleil"],
  fromSun: ["From Sun", "От Солнца", "מהשמש", "Desde el Sol", "Von der Sonne", "Depuis le Soleil"],
  fromEarth: ["From Earth", "От Земли", "מכדור הארץ", "Desde la Tierra", "Von der Erde", "Depuis la Terre"],
  orbitalPeriod: ["Orbital period", "Период обращения", "זמן הקפה", "Período orbital", "Umlaufzeit", "Période orbitale"],
  radius: ["Radius", "Радиус", "רדיוס", "Radio", "Radius", "Rayon"],
  days: ["days", "сут", "ימים", "días", "Tage", "jours"],
  years: ["years", "лет", "שנים", "años", "Jahre", "ans"],
  km: ["km", "км", "ק״מ", "km", "km", "km"],
  au: ["AU", "а.е.", "י״א", "UA", "AE", "UA"],

  // Search
  backToCategories: ["Back to categories", "Назад к категориям", "חזרה לקטגוריות", "Volver a las categorías", "Zurück zu den Kategorien", "Retour aux catégories"],
  closeSearch: ["Close search", "Закрыть поиск", "סגירת החיפוש", "Cerrar búsqueda", "Suche schließen", "Fermer la recherche"],
  searchPlaceholder: ["Search planets, moons, comets, spacecraft…", "Планеты, луны, кометы, аппараты…", "חיפוש כוכבי לכת, ירחים, שביטים, חלליות…", "Buscar planetas, lunas, cometas, naves…", "Planeten, Monde, Kometen, Sonden suchen…", "Planètes, lunes, comètes, sondes…"],
  noMatches: ["No matches for “{q}”.", "Ничего не найдено по запросу «{q}».", "לא נמצאו תוצאות עבור „{q}”.", "No hay resultados para «{q}».", "Keine Treffer für „{q}“.", "Aucun résultat pour « {q} »."],
  browseByCategory: ["Browse by category", "Обзор по категориям", "עיון לפי קטגוריה", "Explorar por categoría", "Nach Kategorie durchsuchen", "Parcourir par catégorie"],

  // Display panel
  closeDisplay: ["Close display options", "Закрыть параметры отображения", "סגירת אפשרויות התצוגה", "Cerrar opciones de visualización", "Anzeigeoptionen schließen", "Fermer les options d'affichage"],
  objects: ["Objects", "Объекты", "עצמים", "Objetos", "Objekte", "Objets"],
  labels: ["Labels", "Подписи", "תוויות", "Etiquetas", "Beschriftungen", "Étiquettes"],
  orbitsScale: ["Orbits & scale", "Орбиты и масштаб", "מסלולים וקנה מידה", "Órbitas y escala", "Bahnen & Maßstab", "Orbites et échelle"],
  orbitLines: ["Orbit lines", "Линии орбит", "קווי מסלול", "Líneas de órbita", "Bahnlinien", "Lignes d'orbite"],
  compressed: ["Compressed distances", "Сжатые расстояния", "מרחקים דחוסים", "Distancias comprimidas", "Gestauchte Abstände", "Distances compressées"],
  trueScale: ["True scale", "Реальный масштаб", "קנה מידה אמיתי", "Escala real", "Maßstabsgetreu", "Échelle réelle"],
  showTips: ["Show tips again", "Показать подсказки снова", "הצגת הטיפים שוב", "Mostrar consejos otra vez", "Tipps erneut anzeigen", "Réafficher les astuces"],
  language: ["Language", "Язык", "שפה", "Idioma", "Sprache", "Langue"],
  autoLang: ["Auto (device language)", "Авто (язык устройства)", "אוטומטי (שפת המכשיר)", "Automático (idioma del dispositivo)", "Automatisch (Gerätesprache)", "Auto (langue de l'appareil)"],

  // Layer / label categories
  moons: ["Moons", "Луны", "ירחים", "Lunas", "Monde", "Lunes"],
  asteroids: ["Asteroids", "Астероиды", "אסטרואידים", "Asteroides", "Asteroiden", "Astéroïdes"],
  comets: ["Comets", "Кометы", "שביטים", "Cometas", "Kometen", "Comètes"],
  dwarfPlanets: ["Dwarf planets", "Карликовые планеты", "כוכבי לכת ננסיים", "Planetas enanos", "Zwergplaneten", "Planètes naines"],
  spacecraft: ["Spacecraft", "Космические аппараты", "חלליות", "Naves espaciales", "Raumsonden", "Sondes spatiales"],
  earthSatellites: ["Earth satellites", "Спутники Земли", "לווייני כדור הארץ", "Satélites terrestres", "Erdsatelliten", "Satellites terrestres"],
  belts: ["Belts", "Пояса", "חגורות", "Cinturones", "Gürtel", "Ceintures"],
  meteorShowers: ["Meteor showers", "Метеорные потоки", "מטרי מטאורים", "Lluvias de meteoros", "Meteorschauer", "Pluies de météores"],
  planetsSun: ["Planets & Sun", "Планеты и Солнце", "כוכבי לכת והשמש", "Planetas y el Sol", "Planeten & Sonne", "Planètes et Soleil"],
  smallObjects: ["Asteroids & comets", "Астероиды и кометы", "אסטרואידים ושביטים", "Asteroides y cometas", "Asteroiden & Kometen", "Astéroïdes et comètes"],
  sunPlanets: ["Sun & planets", "Солнце и планеты", "השמש וכוכבי הלכת", "Sol y planetas", "Sonne & Planeten", "Soleil et planètes"],
  moonsOf: ["Moons of {p}", "Луны: {p}", "הירחים של {p}", "Lunas de {p}", "Monde von {p}", "Lunes de {p}"],
  moonOf: ["Moon of {p}", "Луна: {p}", "ירח של {p}", "Luna de {p}", "Mond von {p}", "Lune de {p}"],

  // Object types
  tStar: ["Star", "Звезда", "כוכב", "Estrella", "Stern", "Étoile"],
  tPlanet: ["Planet", "Планета", "כוכב לכת", "Planeta", "Planet", "Planète"],
  tDwarf: ["Dwarf planet", "Карликовая планета", "כוכב לכת ננסי", "Planeta enano", "Zwergplanet", "Planète naine"],
  tMoonEarth: ["Natural satellite of Earth", "Естественный спутник Земли", "הלוויין הטבעי של כדור הארץ", "Satélite natural de la Tierra", "Natürlicher Satellit der Erde", "Satellite naturel de la Terre"],
  tMoonOf: ["Natural satellite of {p}", "Естественный спутник: {p}", "לוויין טבעי של {p}", "Satélite natural de {p}", "Natürlicher Satellit von {p}", "Satellite naturel de {p}"],
  tMoon: ["Moon", "Луна", "ירח", "Luna", "Mond", "Lune"],
  tAsteroid: ["Asteroid", "Астероид", "אסטרואיד", "Asteroide", "Asteroid", "Astéroïde"],
  tNea: ["Near-Earth asteroid", "Околоземный астероид", "אסטרואיד קרוב ארץ", "Asteroide cercano a la Tierra", "Erdnaher Asteroid", "Astéroïde géocroiseur"],
  tComet: ["Comet", "Комета", "שביט", "Cometa", "Komet", "Comète"],
  tStream: ["Meteoroid stream", "Метеороидный поток", "זרם מטאורואידים", "Corriente de meteoroides", "Meteoroidenstrom", "Courant de météoroïdes"],
  tCraft: ["Spacecraft", "Космический аппарат", "חללית", "Nave espacial", "Raumsonde", "Sonde spatiale"],
  tEarthSat: ["Earth satellite", "Спутник Земли", "לוויין של כדור הארץ", "Satélite terrestre", "Erdsatellit", "Satellite terrestre"],
  tStation: ["Space station (representative orbit)", "Космическая станция (типичная орбита)", "תחנת חלל (מסלול מייצג)", "Estación espacial (órbita representativa)", "Raumstation (repräsentative Bahn)", "Station spatiale (orbite représentative)"],
  tTelescope: ["Space telescope (representative orbit)", "Космический телескоп (типичная орбита)", "טלסקופ חלל (מסלול מייצג)", "Telescopio espacial (órbita representativa)", "Weltraumteleskop (repräsentative Bahn)", "Télescope spatial (orbite représentative)"],
  tSatConst: ["Satellite constellation (representative)", "Спутниковая группировка (типичная)", "קבוצת לוויינים (מייצג)", "Constelación de satélites (representativa)", "Satellitenkonstellation (repräsentativ)", "Constellation de satellites (représentative)"],
  tNav: ["Navigation satellites (representative)", "Навигационные спутники (типичные)", "לווייני ניווט (מייצג)", "Satélites de navegación (representativos)", "Navigationssatelliten (repräsentativ)", "Satellites de navigation (représentatifs)"],
  tGeo: ["Geostationary orbit (representative)", "Геостационарная орбита (типичная)", "מסלול גאוסטציונרי (מייצג)", "Órbita geoestacionaria (representativa)", "Geostationäre Bahn (repräsentativ)", "Orbite géostationnaire (représentative)"],
  around: [" around {p}", " вокруг: {p}", " סביב {p}", " alrededor de {p}", " um {p}", " autour de {p}"],

  // Notes
  noteMoon: ["Approximate: fixed orbit fitted to JPL Horizons on 16 Dec 2026. Distance from its planet: {km} {kmu}.", "Приблизительно: фиксированная орбита, подобранная по JPL Horizons на 16 декабря 2026. Расстояние от планеты: {km} {kmu}.", "בקירוב: מסלול קבוע שהותאם ל-JPL Horizons ב-16 בדצמבר 2026. מרחק מכוכב הלכת: {km} {kmu}.", "Aproximado: órbita fija ajustada a JPL Horizons el 16 dic 2026. Distancia a su planeta: {km} {kmu}.", "Näherung: feste Bahn, angepasst an JPL Horizons am 16. Dez. 2026. Abstand vom Planeten: {km} {kmu}.", "Approximatif : orbite fixe ajustée sur JPL Horizons le 16 déc. 2026. Distance à sa planète : {km} {kmu}."],
  noteShower: ["The marker shows the parent body; the band follows its orbit.", "Маркер показывает родительское тело; полоса следует его орбите.", "הסמן מראה את גוף המקור; הרצועה עוקבת אחר מסלולו.", "El marcador muestra el cuerpo progenitor; la banda sigue su órbita.", "Die Markierung zeigt den Ursprungskörper; das Band folgt seiner Bahn.", "Le marqueur indique le corps parent ; la bande suit son orbite."],
  noteSmall: ["From JPL orbital elements at 16 Dec 2026, propagated on a fixed orbit (approximate).", "По орбитальным элементам JPL на 16 декабря 2026, расчёт по фиксированной орбите (приблизительно).", "לפי אלמנטי המסלול של JPL ב-16 בדצמבר 2026, מחושב במסלול קבוע (בקירוב).", "A partir de elementos orbitales de JPL del 16 dic 2026, propagados en una órbita fija (aproximado).", "Aus JPL-Bahnelementen vom 16. Dez. 2026, auf einer festen Bahn fortgerechnet (Näherung).", "D'après les éléments orbitaux JPL au 16 déc. 2026, propagés sur une orbite fixe (approximatif)."],
  noteCraft: ["Approximate: interpolated from JPL Horizons trajectory samples, 2024–2029.", "Приблизительно: интерполяция по точкам траектории JPL Horizons, 2024–2029.", "בקירוב: אינטרפולציה של נקודות מסלול מ-JPL Horizons, 2024–2029.", "Aproximado: interpolado a partir de muestras de trayectoria de JPL Horizons, 2024–2029.", "Näherung: interpoliert aus Trajektorienpunkten von JPL Horizons, 2024–2029.", "Approximatif : interpolé à partir d'échantillons de trajectoire JPL Horizons, 2024–2029."],
  noteSat: ["Altitude about {km} {kmu}. Distances from Earth in close-up view are exaggerated.", "Высота около {km} {kmu}. Расстояния от Земли при приближении преувеличены.", "גובה כ-{km} {kmu}. המרחקים מכדור הארץ בתצוגה מקרוב מוגזמים.", "Altitud aproximada: {km} {kmu}. Las distancias a la Tierra en la vista cercana están exageradas.", "Höhe etwa {km} {kmu}. Abstände von der Erde sind in der Nahansicht übertrieben.", "Altitude d'environ {km} {kmu}. Les distances à la Terre sont exagérées en vue rapprochée."],

  // About
  closeAbout: ["Close about", "Закрыть", "סגירה", "Cerrar", "Schließen", "Fermer"],
  aboutIntro: ["A real-time 3D view of the solar system: planets, moons, asteroids, comets and spacecraft.", "Трёхмерный вид Солнечной системы в реальном времени: планеты, луны, астероиды, кометы и космические аппараты.", "תצוגת תלת-ממד בזמן אמת של מערכת השמש: כוכבי לכת, ירחים, אסטרואידים, שביטים וחלליות.", "Una vista 3D en tiempo real del sistema solar: planetas, lunas, asteroides, cometas y naves espaciales.", "Eine 3D-Ansicht des Sonnensystems in Echtzeit: Planeten, Monde, Asteroiden, Kometen und Raumsonden.", "Une vue 3D en temps réel du système solaire : planètes, lunes, astéroïdes, comètes et sondes spatiales."],
  aboutSky: ["Sky View shows the sky from your location as you point your phone, with the constellations and their names.", "«Вид неба» показывает небо с вашего местоположения туда, куда направлен телефон, вместе с созвездиями и их названиями.", "מבט שמיים מציג את השמיים מהמיקום שלך בכיוון שאליו הטלפון מופנה, כולל קבוצות הכוכבים ושמותיהן.", "La vista del cielo muestra el cielo desde tu ubicación hacia donde apuntas el teléfono, con las constelaciones y sus nombres.", "Die Himmelsansicht zeigt den Himmel von deinem Standort in der Richtung, in die du das Telefon hältst, mit den Sternbildern und ihren Namen.", "La vue du ciel montre le ciel depuis votre position dans la direction où vous pointez le téléphone, avec les constellations et leurs noms."],
  textures: ["Textures:", "Текстуры:", "מרקמים:", "Texturas:", "Texturen:", "Textures :"],
  aboutTextures: ["planet and moon surface maps by", "карты поверхности планет и лун от", "מפות פני השטח של כוכבי הלכת והירחים מאת", "mapas de superficie de planetas y lunas de", "Oberflächenkarten von Planeten und Monden von", "cartes de surface des planètes et lunes par"],
  aboutTextures2: ["(solarsystemscope.com), licensed under", "(solarsystemscope.com), лицензия", "(solarsystemscope.com), ברישיון", "(solarsystemscope.com), con licencia", "(solarsystemscope.com), lizenziert unter", "(solarsystemscope.com), sous licence"],
  aboutTextures3: ["Maps were downscaled for this app.", "Карты уменьшены для этого приложения.", "המפות הוקטנו עבור אפליקציה זו.", "Los mapas se redujeron para esta aplicación.", "Die Karten wurden für diese App verkleinert.", "Les cartes ont été réduites pour cette application."],
  aboutData: ["Planet positions use JPL approximate Keplerian elements. Earth satellites such as the ISS follow representative orbits, not live tracking.", "Положения планет рассчитаны по приближённым кеплеровым элементам JPL. Спутники Земли, например МКС, показаны на типичных орбитах, а не по данным слежения.", "מיקומי כוכבי הלכת מחושבים לפי אלמנטים קפלריים מקורבים של JPL. לווייני כדור הארץ, כמו תחנת החלל, מוצגים במסלולים מייצגים ולא במעקב חי.", "Las posiciones de los planetas usan elementos keplerianos aproximados de JPL. Los satélites terrestres como la ISS siguen órbitas representativas, no seguimiento en vivo.", "Die Planetenpositionen verwenden genäherte Kepler-Elemente von JPL. Erdsatelliten wie die ISS folgen repräsentativen Bahnen, keiner Live-Verfolgung.", "Les positions des planètes utilisent les éléments képlériens approximatifs de JPL. Les satellites terrestres comme l'ISS suivent des orbites représentatives, pas un suivi en direct."],
  aboutStars: ["Stars and constellations: star catalog and constellation lines from d3-celestial (BSD-3-Clause), based on Hipparcos.", "Звёзды и созвездия: каталог звёзд и линии созвездий из d3-celestial (BSD-3-Clause) на основе Hipparcos.", "כוכבים וקבוצות כוכבים: קטלוג הכוכבים וקווי קבוצות הכוכבים מתוך d3-celestial (BSD-3-Clause), מבוסס Hipparcos.", "Estrellas y constelaciones: catálogo de estrellas y líneas de constelaciones de d3-celestial (BSD-3-Clause), basado en Hipparcos.", "Sterne und Sternbilder: Sternkatalog und Sternbildlinien von d3-celestial (BSD-3-Clause), basierend auf Hipparcos.", "Étoiles et constellations : catalogue d'étoiles et tracés des constellations de d3-celestial (BSD-3-Clause), basés sur Hipparcos."],

  // First-launch hint
  welcome: ["Welcome to Solar System Live", "Добро пожаловать в Solar System Live", "ברוכים הבאים ל-Solar System Live", "Te damos la bienvenida a Solar System Live", "Willkommen bei Solar System Live", "Bienvenue dans Solar System Live"],
  gotIt: ["Got it", "Понятно", "הבנתי", "Entendido", "Verstanden", "Compris"],
};

const IDX: Record<Lang, number> = { en: 0, ru: 1, he: 2, es: 3, de: 4, fr: 5 };

export function tr(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const row = T[key];
  let s = row ? row[IDX[lang]] || row[0] : key;
  if (vars) for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(String(vars[k]));
  return s;
}

// Object names: [ru, he, es, de, fr]; missing entries fall back to English.
type Names = Record<string, [string, string, string, string, string]>;
export const OBJECT_NAMES: Names = {
  sun: ["Солнце", "השמש", "Sol", "Sonne", "Soleil"],
  mercury: ["Меркурий", "כוכב חמה", "Mercurio", "Merkur", "Mercure"],
  venus: ["Венера", "נוגה", "Venus", "Venus", "Vénus"],
  earth: ["Земля", "כדור הארץ", "Tierra", "Erde", "Terre"],
  mars: ["Марс", "מאדים", "Marte", "Mars", "Mars"],
  jupiter: ["Юпитер", "צדק", "Júpiter", "Jupiter", "Jupiter"],
  saturn: ["Сатурн", "שבתאי", "Saturno", "Saturn", "Saturne"],
  uranus: ["Уран", "אורנוס", "Urano", "Uranus", "Uranus"],
  neptune: ["Нептун", "נפטון", "Neptuno", "Neptun", "Neptune"],
  pluto: ["Плутон", "פלוטו", "Plutón", "Pluto", "Pluton"],
  moon: ["Луна", "הירח", "Luna", "Mond", "Lune"],
  phobos: ["Фобос", "פובוס", "Fobos", "Phobos", "Phobos"],
  deimos: ["Деймос", "דימוס", "Deimos", "Deimos", "Déimos"],
  io: ["Ио", "איו", "Ío", "Io", "Io"],
  europa: ["Европа", "אירופה", "Europa", "Europa", "Europe"],
  ganymede: ["Ганимед", "גנימד", "Ganímedes", "Ganymed", "Ganymède"],
  callisto: ["Каллисто", "קליסטו", "Calisto", "Kallisto", "Callisto"],
  mimas: ["Мимас", "מימס", "Mimas", "Mimas", "Mimas"],
  enceladus: ["Энцелад", "אנקלדוס", "Encélado", "Enceladus", "Encelade"],
  tethys: ["Тефия", "טתיס", "Tetis", "Tethys", "Téthys"],
  dione: ["Диона", "דיוני", "Dione", "Dione", "Dioné"],
  rhea: ["Рея", "ריאה", "Rea", "Rhea", "Rhéa"],
  titan: ["Титан", "טיטאן", "Titán", "Titan", "Titan"],
  iapetus: ["Япет", "יאפטוס", "Jápeto", "Iapetus", "Japet"],
  miranda: ["Миранда", "מירנדה", "Miranda", "Miranda", "Miranda"],
  ariel: ["Ариэль", "אריאל", "Ariel", "Ariel", "Ariel"],
  umbriel: ["Умбриэль", "אומבריאל", "Umbriel", "Umbriel", "Umbriel"],
  titania: ["Титания", "טיטניה", "Titania", "Titania", "Titania"],
  oberon: ["Оберон", "אוברון", "Oberón", "Oberon", "Obéron"],
  triton: ["Тритон", "טריטון", "Tritón", "Triton", "Triton"],
  charon: ["Харон", "כארון", "Caronte", "Charon", "Charon"],
  vesta: ["Веста", "וסטה", "Vesta", "Vesta", "Vesta"],
  pallas: ["Паллада", "פאלאס", "Palas", "Pallas", "Pallas"],
  hygiea: ["Гигея", "היגיאה", "Higía", "Hygiea", "Hygie"],
  apophis: ["Апофис", "אפופיס", "Apofis", "Apophis", "Apophis"],
  ceres: ["Церера", "קרס", "Ceres", "Ceres", "Cérès"],
  eris: ["Эрида", "אריס", "Eris", "Eris", "Éris"],
  haumea: ["Хаумеа", "האומיה", "Haumea", "Haumea", "Hauméa"],
  makemake: ["Макемаке", "מאקה-מאקה", "Makemake", "Makemake", "Makémaké"],
  halley: ["1P/Галлея", "1P/האלי", "1P/Halley", "1P/Halley", "1P/Halley"],
  "67p": ["67P/Чурюмова — Герасименко", "67P/צ'וריומוב-גרסימנקו", "67P/Churyumov-Gerasimenko", "67P/Tschurjumow-Gerassimenko", "67P/Tchourioumov-Guérassimenko"],
  encke: ["2P/Энке", "2P/אנקה", "2P/Encke", "2P/Encke", "2P/Encke"],
  perseids: ["Поток Персеид", "זרם הפרסאידים", "Corriente de las Perseidas", "Perseiden-Strom", "Courant des Perséides"],
  geminids: ["Поток Геминид", "זרם הג'מינידים", "Corriente de las Gemínidas", "Geminiden-Strom", "Courant des Géminides"],
  voyager1: ["Вояджер-1", "וויאג'ר 1", "Voyager 1", "Voyager 1", "Voyager 1"],
  voyager2: ["Вояджер-2", "וויאג'ר 2", "Voyager 2", "Voyager 2", "Voyager 2"],
  newhorizons: ["Новые горизонты", "ניו הורייזונס", "New Horizons", "New Horizons", "New Horizons"],
  pioneer10: ["Пионер-10", "פיוניר 10", "Pioneer 10", "Pioneer 10", "Pioneer 10"],
  pioneer11: ["Пионер-11", "פיוניר 11", "Pioneer 11", "Pioneer 11", "Pioneer 11"],
  parker: ["Солнечный зонд «Паркер»", "הגשושית הסולארית פרקר", "Sonda Solar Parker", "Parker Solar Probe", "Sonde Parker Solar Probe"],
  jwst: ["Джеймс Уэбб (JWST)", "ג'יימס וב (JWST)", "JWST", "JWST", "JWST"],
  juno: ["Юнона", "ג'ונו", "Juno", "Juno", "Juno"],
  lucy: ["Люси", "לוסי", "Lucy", "Lucy", "Lucy"],
  psyche: ["Психея", "פסיכה", "Psyche", "Psyche", "Psyché"],
  clipper: ["Europa Clipper", "אירופה קליפר", "Europa Clipper", "Europa Clipper", "Europa Clipper"],
  iss: ["МКС", "תחנת החלל הבינלאומית", "ISS", "ISS", "ISS"],
  hubble: ["Хаббл", "האבל", "Hubble", "Hubble", "Hubble"],
  starlink: ["Оболочка Starlink", "מעטפת Starlink", "Capa de Starlink", "Starlink-Schale", "Coquille Starlink"],
  gps: ["Оболочка GPS", "מעטפת GPS", "Capa de GPS", "GPS-Schale", "Coquille GPS"],
  geo: ["Геостационарное кольцо", "הטבעת הגאוסטציונרית", "Anillo geoestacionario", "Geostationärer Ring", "Anneau géostationnaire"],
};

export function objName(lang: Lang, key: string, fallback: string): string {
  if (lang === "en") return fallback;
  const n = OBJECT_NAMES[key];
  return n ? n[IDX[lang] - 1] || fallback : fallback;
}

/** Locale used for dates and numbers. */
export const localeOf = (lang: Lang): string => ({ en: "en-US", ru: "ru-RU", he: "he-IL", es: "es-ES", de: "de-DE", fr: "fr-FR" }[lang]);

export const LAYER_KEY: Record<string, string> = { moons: "moons", asteroids: "asteroids", comets: "comets", dwarfs: "dwarfPlanets", craft: "spacecraft", sats: "earthSatellites", belts: "belts", showers: "meteorShowers" };
export const LABEL_KEY: Record<string, string> = { planets: "planetsSun", moons: "moons", dwarfs: "dwarfPlanets", small: "smallObjects", craft: "spacecraft" };

/** First-launch tips. */
export const HINTS: Record<Lang, string[]> = {
  en: ["Drag to orbit, pinch to zoom.", "Tap any object to fly to it and see details. Double-tap empty space to zoom in.", "Use Search to find or browse objects, and Display to toggle objects, labels and orbits.", "Control time at the bottom: play, pause, speed and Now."],
  ru: ["Проведите пальцем, чтобы вращать, и сведите пальцы, чтобы изменить масштаб.", "Коснитесь объекта, чтобы подлететь к нему и увидеть сведения. Дважды коснитесь пустого места, чтобы приблизить.", "Ищите объекты через «Поиск», а в «Отображении» включайте объекты, подписи и орбиты.", "Внизу можно управлять временем: пуск, пауза, скорость и «Сейчас»."],
  he: ["גררו כדי לסובב, צבטו כדי לשנות את התקריב.", "הקישו על עצם כדי לטוס אליו ולראות פרטים. הקישו פעמיים על מקום ריק כדי להתקרב.", "השתמשו בחיפוש כדי למצוא או לעיין בעצמים, ובתצוגה כדי להפעיל עצמים, תוויות ומסלולים.", "שלטו בזמן בתחתית המסך: הפעלה, השהיה, מהירות ו׳עכשיו׳."],
  es: ["Arrastra para orbitar y pellizca para hacer zoom.", "Toca cualquier objeto para volar hasta él y ver detalles. Toca dos veces un espacio vacío para acercarte.", "Usa Buscar para encontrar o explorar objetos, y Visualización para activar objetos, etiquetas y órbitas.", "Controla el tiempo abajo: reproducir, pausa, velocidad y Ahora."],
  de: ["Ziehen zum Umkreisen, zwei Finger zum Zoomen.", "Tippe ein Objekt an, um hinzufliegen und Details zu sehen. Doppeltippe auf eine freie Stelle zum Heranzoomen.", "Mit der Suche findest du Objekte, unter Anzeige schaltest du Objekte, Beschriftungen und Bahnen um.", "Unten steuerst du die Zeit: Abspielen, Pause, Geschwindigkeit und Jetzt."],
  fr: ["Faites glisser pour orbiter, pincez pour zoomer.", "Touchez un objet pour voler jusqu'à lui et voir ses détails. Touchez deux fois un espace vide pour zoomer.", "Utilisez la Recherche pour trouver ou parcourir les objets, et l'Affichage pour activer objets, étiquettes et orbites.", "Contrôlez le temps en bas : lecture, pause, vitesse et Maintenant."],
};
