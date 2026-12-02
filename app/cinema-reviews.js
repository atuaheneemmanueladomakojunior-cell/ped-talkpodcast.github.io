(() => {
  const grid = document.getElementById('cinemaReviewGrid');
  if (!grid) return;
  const films = [
    {title:'The Forge',year:'2024',genre:'Drama · Discipleship',poster:'the-forge.jpg'},
    {title:'War Room',year:'2015',genre:'Drama · Faith',poster:'war-room.jpg'},
    {title:'Overcomer',year:'2019',genre:'Drama · Family',poster:'overcomer.jpg'},
    {title:'Jingle Jangle: A Christmas Journey',year:'2020',genre:'Family · Musical',poster:'jingle-jangle.jpg'},
    {title:'Sarah’s Oil',year:'2025',genre:'Drama · True story',poster:'sarahs-oil.jpg'}
  ];
  grid.innerHTML = films.map(film =>
    '<article class="cinema-review-card"><div class="cinema-review-poster"><img src="./assets/cinema/posters/'+film.poster+'" alt="'+film.title+' official movie poster" loading="lazy" decoding="async"></div><div class="cinema-review-card-copy"><strong>'+film.title+'</strong></div></article>'
  ).join('');
})();
