import { prisma } from "@/lib/db";
import { mesDe, somarMes } from "./meta";

// Qual box cada pagamento cobre.
//
// Tem quem pague no mes anterior pela box do mes (paga adiantado) e quem pague
// no proprio mes. A regra, por assinante:
// - o pagamento cobre a box do mes em que foi pago, ou do mes seguinte se ela
//   "paga adiantado";
// - mas nunca a mesma box de um pagamento anterior: cada pagamento pago vai pra
//   proxima box da fila (o Seal cobra a cada 30 dias, entao pode cair duas
//   cobrancas no mesmo mes, e a segunda e da box seguinte);
// - pagamento com a box escolhida a mao (boxTravada) fica como esta, e os
//   seguintes continuam a fila a partir dele.
// Pendentes e falhas mostram a box que cobririam, sem andar a fila.

type Cobr = { id: string; data: Date; status: string; box: string | null; boxTravada: boolean };

export function calcularBoxes(cobrancas: Cobr[], pagaAdiantado: boolean): Map<string, string> {
  const ordem = [...cobrancas].sort((a, b) => a.data.getTime() - b.data.getTime());
  const resultado = new Map<string, string>();
  let ultima = null as string | null; // ultima box ja paga
  for (const c of ordem) {
    const natural = somarMes(mesDe(c.data), pagaAdiantado ? 1 : 0);
    const proxima: string = ultima && somarMes(ultima, 1) > natural ? somarMes(ultima, 1) : natural;
    const box: string = c.boxTravada && c.box ? c.box : proxima;
    resultado.set(c.id, box);
    if (c.status === "paga") ultima = ultima && ultima > box ? ultima : box;
  }
  return resultado;
}

export async function recalcularBoxes(assinanteId?: string): Promise<number> {
  const assinantes = await prisma.ubAssinante.findMany({
    where: assinanteId ? { id: assinanteId } : undefined,
    select: {
      pagaAdiantado: true,
      cobrancas: { select: { id: true, data: true, status: true, box: true, boxTravada: true } },
    },
  });
  let mudou = 0;
  for (const a of assinantes) {
    const boxes = calcularBoxes(a.cobrancas, a.pagaAdiantado);
    for (const c of a.cobrancas) {
      const box = boxes.get(c.id)!;
      if (box === c.box) continue;
      await prisma.ubCobranca.update({ where: { id: c.id }, data: { box } });
      mudou += 1;
    }
  }
  return mudou;
}
