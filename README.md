# Zancle Meteo

## Beta 1.0.9 (sviluppo)

Nella scheda **Mare**, i comandi **Panoramica**, **Ganzirri** e **Punta Pezzo** centrano la mappa dello Stretto. I comandi **Montante** e **Scendente** riportano alla panoramica per mostrare la direzione schematica, non una previsione. Se la mappa non si carica, il collegamento alle previsioni originali rimane disponibile nella stessa scheda.

## Correnti dello Stretto

Nuovo pannello con selezione Ganzirri/Punta Pezzo, grafico e tabella pronti a visualizzare un feed JSON autorizzato, validato per data, formato e intervallo di 30 minuti.
IMPORTANTISSIMO: il feed NON è configurato e non viene effettuato scraping automatico dal sito dei Piloti. Citare la fonte non equivale ad autorizzazione al riutilizzo. In assenza di feed l'app mostra chiaramente lo stato non disponibile e il link originale. Nessun valore inventato.
Per attivare dopo autorizzazione: configurare window.ZANCLE_CORRENTI_API_URL prima del caricamento di stretto-data.js. JSON documentato nel sorgente.
