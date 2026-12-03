// Persistência do piloto no DynamoDB: uma tabela, chave (col, k), valor em JSON.
import { DynamoDBClient, ScanCommand, TransactWriteItemsCommand } from "@aws-sdk/client-dynamodb";
import { consolidar } from "./lambda.mjs";

export function persistenciaDynamo(tabela) {
  const db = new DynamoDBClient({});
  return {
    async carregar() {
      const dados = {}; let inicio;
      do {
        const r = await db.send(new ScanCommand({ TableName: tabela, ConsistentRead: true, ExclusiveStartKey: inicio }));
        for (const it of r.Items || []) (dados[it.col.S] ??= {})[it.k.S] = JSON.parse(it.v.S);
        inicio = r.LastEvaluatedKey;
      } while (inicio);
      return dados;
    },
    async aplicar(ops) {
      const fin = consolidar(ops);
      if (!fin.length) return;
      if (fin.length > 100) throw new Error("Transação grande demais.");
      const itens = fin.map(o => o.tipo === "apagar"
        ? { Delete: { TableName: tabela, Key: { col: { S: o.c }, k: { S: o.chave } } } }
        : { Put: { TableName: tabela, Item: { col: { S: o.c }, k: { S: o.chave }, v: { S: JSON.stringify(o.valor) } },
            ...(o.tipo === "inserir" ? { ConditionExpression: "attribute_not_exists(k)" } : {}) } });
      try { await db.send(new TransactWriteItemsCommand({ TransactItems: itens })); }
      catch (e) {
        if (e.name === "TransactionCanceledException" || e.name === "ConditionalCheckFailedException") { const c = new Error("conflito"); c.conflito = true; throw c; }
        throw e;
      }
    },
  };
}
