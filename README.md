# Zancle Meteo

## Beta 1.0.11 (sviluppo)

La mappa dello Stretto usa un'unica freccia con punta allineata al gambo, bordo scuro e colori ripresi nella legenda: azzurro per montante, corallo per scendente. È sempre uno schema direzionale, non una previsione né un'indicazione di velocità.

## Beta 1.0.10

Il grafico usa un asse orario fisso 00:00–23:30, rimette in ordine le righe e non collega punti separati da intervalli mancanti. La tabella distingue l'assenza del dato da zero nodi. Il feed resta disattivato; i test usano solo valori fittizi.

Contratto del feed: `{source: 'Piloti dello Stretto', date: 'YYYY-MM-DD', updated_at: 'ISO 8601', interval_minutes: 30, rows: [{time: 'HH:MM', ganzirri: 1.2, punta_pezzo: -0.5}]}`. Data e orari sono civili di Europe/Rome. Il formato attuale rifiuta orari ripetuti: per l'ora solare autunnale si dovrà concordare con il fornitore un formato che distingua i due orari con un offset.

Test locali, senza dipendenze: `node --test tests/stretto-data.test.cjs`.

## Beta 1.0.9

Nella scheda **Mare**, i comandi **Panoramica**, **Ganzirri** e **Punta Pezzo** centrano la mappa dello Stretto. I comandi **Montante** e **Scendente** riportano alla panoramica per mostrare la direzione schematica, non una previsione. Se la mappa non si carica, il collegamento alle previsioni originali rimane disponibile nella stessa scheda.

## Correnti dello Stretto

Nuovo pannello con selezione Ganzirri/Punta Pezzo, grafico e tabella pronti a visualizzare un feed JSON autorizzato, validato per data, formato e intervallo di 30 minuti.
IMPORTANTISSIMO: il feed NON è configurato e non viene effettuato scraping automatico dal sito dei Piloti. Citare la fonte non equivale ad autorizzazione al riutilizzo. In assenza di feed l'app mostra chiaramente lo stato non disponibile e il link originale. Nessun valore inventato.
Per attivare dopo autorizzazione: configurare window.ZANCLE_CORRENTI_API_URL prima del caricamento di stretto-data.js. JSON documentato nel sorgente.
