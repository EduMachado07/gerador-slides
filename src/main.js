/* main.js — Entrada do app.
   Etapa 4 (D-054): `?ui=nova` abre a interface nova (src/app/). Sem o parâmetro, abre a interface da v51 (src/ui/),
   que continua padrão até o fim da etapa. Cada interface carrega num módulo próprio, com o CSS dela. */
if(new URLSearchParams(location.search).get('ui') === 'nova') import('./app/main.tsx');
else import('./ui/legacyMain.js');
