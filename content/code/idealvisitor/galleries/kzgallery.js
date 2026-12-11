/* =====================================================================
   IDEAL VISITOR · section "KZ gallery"
   The list itself is read from GitHub (kzgallery's VR repositories); this file only helps
   to give each one a proper title / artist / year and the kzgallery.com page.
   ===================================================================== */
(window.IV_DATA = window.IV_DATA || {}).kzgallery = {

  // all KZ gallery VR repositories known so far (GitHub is asked only to find new ones)
  knownRepos: ["2020", "algroznykh", "andrey", "artheism", "bags", "bubbles", "cyberborea", "cyberfest", "drift", "dukhireki", "hiroshige", "hive", "inmylifetime", "kaz", "kosinskaya", "kzgallery.github.io", "landscape", "layers", "lenin-island", "midsummer", "mypalace", "nadya", "navigatio", "nestor", "oh", "pasmur", "privacy", "rtkn", "syndrome", "thekeytoeternity", "thereshouldbeanamehere", "yufa", "zero"],

  // repositories that are not (working) exhibitions
  skipRepos: ['kzgallery.github.io', 'portals', 'dukhireki'],

  // repositories whose names do not match their exhibition automatically
  repoExh: {
    nestor: 'dukhi-reki/dukhi-reki',        // in Nov 2022 the gallery put Dukhi reki into the 'nestor' repo
    inmylifetime: 'robert-owusu/in-my-lifetiiime',
    rtkn: 'dmitry-rotkin/landscape-tragedy',
    andrey: 'andrey-rudyev/caviart',
    bags: 'stas-bags/exhibition-1984',
  },

  // exhibitions shown straight from kzgallery.com pages (works only if kzgallery.com allows reading from other sites)
  pages: [],   // e.g. 'anna-shmykova/hvac'

  // kzgallery.com/exhibitions/ in site order: [year, title, artist, page address after /exhibitions/]
  exhibitions: [
  [2026,'Smoke-scrolling','Ili Pavlov','ili-pavlov/smoke-scrolling'],
  [2024,'The pondest pond','Asya Marakulina','asyamarakulina/the-pondest-pond'],
  [2023,'Hyperbaric oxygenation','Stas Bags','stas_bags/hyperbaric-oxygenation'],
  [2023,'Time Snail','Tsikarishvili','tsikarishvili/time-snail'],
  [2022,'Dukhi reki','','dukhi-reki/dukhi-reki'],
  [2022,'HVAC','Anna Shmykova','anna-shmykova/hvac'],
  [2022,"Kaspar Hauser's Phantom Family",'','kaspar-hausers-phantom-family/kaspar-hausers-phantom-family'],
  [2022,'Velimir in a mousetrap','','velimir-in-a-mousetrap/velimir-in-a-mousetrap'],
  [2022,'Ambush','Dmitry Zhiltsov','dmitry-zhiltsov/ambush'],
  [2021,'2022','','2022/2022'],
  [2021,'You will never identify me','','ywnim/you-will-never-identify-me'],
  [2021,'Balance Cage','Anna Rotaenko','anna-rotaenko/balance-cage-anna-rotaenko'],
  [2021,'Stylus Drawings','Konstantin Salamatin','konstantin-salamatin/stylus-drawings-konstantin-salamatin'],
  [2021,'Sleep paralysis','Lada Uchaeva','lada-uchaeva/sleep-paralysis-lada-uchaeva'],
  [2021,'Illusion','Anton Batishev','anton-batishev/holo_graphic_neurovision-anton-batishev'],
  [2020,'2021','','2021/2021'],
  [2020,'Garden of the Academy of Arts','Nestor Engelke','nestor-engelke/garden-of-the-academy-of-arts-named-after-e-nestor-engelke'],
  [2020,'in the cloud with data','Aleksandr Groznykh','aleksandr-groznykh/in-the-cloud-with-data-aleksandr-groznykh'],
  [2020,'Transgression st.','Fedor Hiroshige','fedor-hiroshige/transgression-st-fedor-hiroshige'],
  [2020,'Lenin Island','Aydar Bekchintayev','aidar-bekchintaev/lenin-island-aydar-bekchintayev'],
  [2020,'Mid-Summer','Anna Andrzhievskaya','anna-andrzhievskaya/mid-summer-anna-andrzhievskaya'],
  [2020,'Reincarnation Zero','Galina Bleikh & Elena Serebryakova','reincarnation-zero/reincarnation-zero'],
  [2020,'Apocalyptic Syndrome','','apocalyptic-syndrome/apocalyptic-syndrome'],
  [2020,'Drift','Sveta Mäkelä','sveta-makela/drifting'],
  [2020,'Landscape tragedy','Dmitry Rotkin','dmitry-rotkin/landscape-tragedy'],
  [2020,'Navigatio','Anna Tagantzeva-Kobzeva','anna-tagantzeva-kobzeva/navigation'],
  [2020,'Cyberborea','Alek Borisov','alek-borisov/cyberborea'],
  [2020,'CAVIAR(t)','Andrey Rudyev','andrey-rudyev/caviart'],
  [2019,'2020 new year','','2020/2020'],
  [2019,'Nonrandom Stories','Alice Yufa','alice-yufa/nonrandom-stories'],
  [2019,'Pits','Pasmur Rachuiko','pasmur-rachuiko/pits'],
  [2019,'Dreams in weightlessness','Nadya Kosinskaya','nadya-kosinskaya/dreams-in-weightlessness'],
  [2019,'Artheism','Aleksandr Cipsone','aleksandr-cipsone/artheism'],
  [2019,'Hive','Alexander Belov','alexander-belov/hive'],
  [2019,'The Key to Eternity','Stas Kazimov','stas-kazimov/the-key-to-eternity'],
  [2019,'Bubbles on lap sports pants','Evgenii Butenko','evgenii-butenko/bubbles-on-lap-sports-pants'],
  [2019,'Landscape','Denis Uranov','denis-uranov/landscape'],
  [2019,'My Palace','Ilya Ovsyannikov','ilya-ovsyannikov/my-palace'],
  [2019,'IN MY LIFETIIIME','Robert Owusu III','robert-owusu/in-my-lifetiiime'],
  [2019,'There should be a name here','Tasha Kapushon','tasha-kapushon/there-should-be-a-name-here'],
  [2018,'happy New Year!','','happy-new-year/happy-new-year'],
  [2018,'Dinosaurs in the city','KaMi 1','kami1/dinosaurs-in-the-city'],
  [2018,'Sports mood','Margarita Baranova','margarita-baranova/sports-mood'],
  [2018,'In the village','Elizaveta Frolova','frolovaelizaveta/in-the-village'],
  [2018,'Point morphology','Igor Sever','igor-sever/point-morphology'],
  [2018,'Psycho','Andrey Pomulev','pomulev/psycho'],
  [2018,'Insomnia','Kristina Malygina','kristina-malygina/insomnia'],
  [2018,'Unconventional','Amy Pieterse','amy-pieterse/unconventional'],
  [2018,'Space','Anna Krasnaya','anna-krasnaya/space'],
  [2018,'Stunning view from the window','Anastasiya Zavjalova','nasty-zavjalova/stunning-view-from-the-window'],
  [2018,'Philosophy of color','Victor Khanyan','victor-khanyan/philosophy-of-color'],
  [2018,'Birds of my soul','Mila Severtseva','milasevertseva/birds-of-my-soul'],
  [2018,'Colors','George and Daria Yetoyevy-Orgish','george-and-daria-yetoyevy-orgish/colors'],
  [2018,'Installation art','Nastya Serge','nastya-serge/installation-art'],
  [2018,'Gadyonish','Vitaly Dobrov','vitalydobrov/gadyonish'],
  [2018,'Animal farm','Katerina Muravuova','katerina-muravuova/animal-farm'],
  [2018,'Building primitives','Nadya Albul','nadya-albul/building-primitives'],
  [2017,'Birdwatching','Andrey Lublinsky','andrey-lublinsky/andrey-lublinsky'],
  [2017,'Want to find the Way out – create','Anastasia Poliakova','want-to-find-the-way-out-create'],
  [2017,'Pigeon mail','','pigeon-mail/pigeon-mail'],
  [2017,'1984','Stas Bags','stas-bags/exhibition-1984'],
],
};
