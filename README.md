# ForgeLayer3D — Seller Command Center

Painel inicial em português para ForgeLayer3Dus (Etsy/eBay EUA). **Não contém métricas simuladas. Não existe operação de publicação ou modificação de anúncios.**

## O que funciona
- Sete espaços de especialistas: mercado, produtos, marketplace, anúncios, fotos, atendimento e logística.
- Links de pesquisa de vendidos no eBay, concorrentes Etsy e tendências Google; a coleta de evidências é manual.
- Calculadora de margem em USD, rascunhos editáveis por cópia, aprovação interna, exportação JSON e armazenamento local no navegador.
- API Vercel protegida por senha exclusiva; consulta Etsy/eBay somente leitura; backup opcional Supabase; análise IA opcional sob demanda.

## Deploy
1. Em https://vercel.com/new, importe este repositório. Framework: Other. A configuração no repositório publica `public/` e as funções em `api/`.
2. Antes de usar a API, crie em Settings → Environment Variables uma senha aleatória exclusiva com 20+ caracteres chamada `DASHBOARD_PASSWORD`. Nunca use uma senha de outra conta.
3. Configure as integrações conforme abaixo e faça redeploy. A página do painel é pública enquanto não houver proteção de acesso no deploy, mas a API exige senha e os rascunhos locais ficam no próprio navegador. Para uso comercial, habilite também proteção de acesso ao deploy ou autenticação de usuário. Não use computador compartilhado ou armazene dados pessoais de compradores nos rascunhos.
4. Abra a URL do deploy, clique em Conectar serviços e insira a senha do painel. A senha permanece somente na memória da aba.
5. Faça uma consulta em Gerente de marketplaces. Verifique separadamente cada resultado.

## Variáveis de ambiente e permissões
Veja `.env.example`. Nunca coloque valores reais no GitHub, no navegador ou no chat. O Etsy usa OAuth interativo com PKCE e tokens cifrados no Supabase; eBay requer tokens válidos emitidos pelo seu aplicativo autorizado.
- Etsy: configure `ETSY_KEYSTRING`, `ETSY_SHARED_SECRET` e o Supabase. Registre exatamente `https://forgelayer3d.vercel.app/api/etsy-callback` nas URLs de callback do aplicativo Etsy aprovado. Execute o schema atualizado no Supabase; entre no painel, abra Conexões e dados e clique em Autorizar Etsy. O fluxo solicita somente `listings_r transactions_r`, verifica a loja ForgeLayer3Dus e salva tokens cifrados em uma tabela separada, nunca no backup. A renovação ocorre sob demanda. Rotação da chave de serviço do Supabase requer reautorizar Etsy. [Documentação](https://developers.etsy.com/documentation/essentials/authentication/).
- eBay: `EBAY_ACCESS_TOKEN` (token de usuário, não de aplicação) ou `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`, `EBAY_REFRESH_TOKEN` para renovação. Solicite os escopos sell.inventory.readonly e sell.fulfillment.readonly. [Documentação](https://developer.ebay.com/api-docs/sell/fulfillment/resources/order/methods/getOrders). Inventory API não retorna necessariamente anúncios criados pelo site/eBay Seller Hub. As consultas usam a primeira página (100 registros) e exibem contagem retornada pelo serviço, sem somar incorretamente vendas incompletas.
- Supabase: execute `supabase/schema.sql` no SQL Editor. Configure `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` exclusivamente nas variáveis privadas do servidor. RLS e grants impedem leitura pública. O backup manual é de um único proprietário, não sincroniza automaticamente.
- IA: configure `OPENAI_API_KEY` e `OPENAI_MODEL` com um modelo compatível com Chat Completions disponível na sua conta da API. Isso é opcional e pode gerar cobrança na conta OpenAI API, separada da assinatura ChatGPT. Clicar em Analisar envia o texto fornecido para a API. Não insira dados pessoais. IA não pesquisa web automaticamente neste endpoint; baseia-se nas evidências inseridas e pode errar.

## Desenvolvimento e teste
Node 22. `npm test` executa os testes unitários. Para rodar funções e site localmente, instale Vercel CLI e use `npm run dev`. Não há pacotes obrigatórios para o app em produção.

## Próximas etapas
Validação da autorização OAuth do Etsy em produção; paginação completa; leitura dos anúncios eBay que não são Inventory API; dados de conversão quando oficialmente disponíveis; automação agendada de pesquisa com fontes verificadas; upload de fotos reais; autenticação individual e auditoria.
Não há sete processos automáticos ativos neste repositório; os sete especialistas são fluxos de trabalho e análise IA sob demanda. Não há integração efetivamente validada até que credenciais reais estejam configuradas e os testes de conexão concluídos.
