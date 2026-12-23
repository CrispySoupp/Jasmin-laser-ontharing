module.exports = {
  content: ['./*.html', './assets/*.js'],
  theme: { extend: {
    colors: {
      terracotta: {50:'#fdf5f3',100:'#fbe8e3',200:'#f5cdc4',300:'#eca897',400:'#e07f6a',500:'#c9634d',600:'#b5503d',DEFAULT:'#B5503D'},
      rose: {dust:'#C17A6F'}, gold:{soft:'#C9A96E',light:'#E8D5A3'}, cream:{DEFAULT:'#FAF5F0',dark:'#F2EAE0'}, brown:{warm:'#6B4C3B'},
    },
    fontFamily: {serif:['"Playfair Display"','Georgia','serif'],sans:['"Inter"','system-ui','sans-serif']}
  } }
};
