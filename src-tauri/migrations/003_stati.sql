-- I documenti salvati non sono più bozze: fatture "emessa"/"pagata", DDT "emesso".
UPDATE documents SET stato = 'emessa' WHERE tipo IN ('fattura','nota_credito') AND stato = 'bozza';
UPDATE documents SET stato = 'pagata' WHERE tipo = 'fattura' AND id IN (SELECT document_id FROM payments WHERE document_id IS NOT NULL GROUP BY document_id HAVING MIN(pagato) = 1);
UPDATE documents SET stato = 'emesso' WHERE tipo = 'ddt' AND stato = 'bozza';
