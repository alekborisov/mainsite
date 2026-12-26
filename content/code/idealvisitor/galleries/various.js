/* =====================================================================
   IDEAL VISITOR · section "Various": a mix of anything the player can walk through.
   Each line says what it is:
     type: 'sf'  Sketchfab model         { type: 'sf', uid: '...', title, place }
     type: 'wm'  Wikimedia 360° tour     { type: 'wm', title, place, credit, rooms: ['Commons file name', ...] }
     type: 'kz'  panorama exhibition by address (A-Frame portals like KZ gallery, or iPanorama 360)
                                         { type: 'kz', url: 'https://...', title, artist, year }
   ===================================================================== */
(window.IV_DATA = window.IV_DATA || {}).various = [
  { type: 'wm', title: 'Great interiors 360', place: 'cathedrals by Diliff', added: '2026-12-10',
    rooms: [
      'Laon Cathedral Interior 360x180, Picardy, France - Diliff.jpg',
      'Soissons Cathedral Interior 360x180, Picardy, France - Diliff.jpg',
      'Christ Church Cathedral Nave 360x180, Dublin, Ireland - Diliff.jpg',
      'Brompton Oratory 360x180, London, UK - Diliff.jpg',
      'Chapel Royal 360x180, Dublin Castle, Dublin, Ireland - Diliff.jpg',
    ] },
  { type: 'sf', uid: '3908d8b3ef3c4e98a6689b90a1f0ecf3', title: 'House of Painters', place: 'Zalipie, Poland · scan by NANO', added: '2026-12-10' },
  { type: 'sf', uid: 'a30da1f998314851a157ba6f0a0f3b1b', title: 'Cabinet of Curiosities', place: 'Dream World · dreamworld.space', added: '2026-12-10' },
  { type: 'sf', uid: '31383323950d47df8379d9be2b9634d1', title: 'Clouds Room', place: 'Dream World · dreamworld.space', added: '2026-12-10' },
  { type: 'sf', uid: '24ef22fdf2d94811b9b84455f81f7054', title: "Dissenters' Chapel Crypt", place: 'Kensal Green, London \u00B7 scan by artfletch', added: '2026-12-14' },
  { type: 'sf', uid: '1a9b6babba9043e7b73312086bb8a367', title: 'ZENTRIPETAL 2026', place: 'Galerie Lindenhof, Raabs \u00B7 by MWintersberger', added: '2026-12-25' },
];
