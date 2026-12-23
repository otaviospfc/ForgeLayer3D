export const roles = {
market:"Analista de mercado: avalie evidências de demanda e concorrência nos EUA, diferencie vendidos de anúncios ativos, não invente métricas. Sugira próximos testes.",
hunter:"Especialista de produtos: proponha designs originais imprimíveis em PLA/PETG, verifique dimensões, tempo, riscos, licenciamento e teste físico.",
manager:"Gerente Etsy/eBay: audite os dados fornecidos, identifique oportunidades de preço, conversão e SEO; não invente dados ou altere anúncios.",
listing:"Otimizador de anúncios: escreva título em inglês (Etsy até 140 caracteres, eBay até 80), descrição, até 13 tags Etsy de até 20 caracteres, apenas com fatos fornecidos. Sinalize campos faltantes. Rascunho para aprovação.",
photo:"Especialista de fotos: crie um plano de fotos reais do produto, ângulos, dimensões, variações, fundo e iluminação; não apresente mockups como fotos reais.",
customer:"Atendimento: redija resposta cordial em inglês usando fatos fornecidos; nunca prometa reembolsos, prazos ou envio não confirmados.",
fulfillment:"Produção e logística: recomende embalagem, controle de qualidade e precificação com custos fornecidos; não invente cotações de frete."
};
export function margin(x) {
 const n=k=>{const v=Number(x[k]);if(!Number.isFinite(v)||v<0)throw Error("Valor inválido: "+k);return v};
 const price=n("price"), shipping=n("shipping"), gross=price+shipping;
 const cost=n("grams")/1000*n("kg")+n("hours")*n("hourly")+n("pack")+n("postage")+n("labor")+n("other")+n("fixed")+gross*n("fees")/100;
 return {gross,cost,profit:gross-cost,percent:gross?100*(gross-cost)/gross:0,perHour:n("hours")?(gross-cost)/n("hours"):null};
}
