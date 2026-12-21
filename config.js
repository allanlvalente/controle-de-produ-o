// =====================================================================
// CONFIGURAÇÃO DO APLICATIVO
// Cole aqui os dados do seu projeto Supabase
// (Supabase > Project Settings > API Keys / Data API).
// A chave "anon" / "publishable" pode ficar pública: quem protege os
// dados são as regras criadas pelo arquivo banco.sql.
// NUNCA cole aqui a chave "service_role" / "secret".
// =====================================================================
window.CONFIG = {
  url: 'https://oorfmqwmdlcuauhtqvvs.supabase.co',
  key: 'sb_publishable_HlQW8PcfYrHxb6M2q6Bfig_UbD5X2-L',

  // Sai sozinho depois de X minutos sem uso (computador compartilhado)
  inatividadeMin: 20,

  // Picotagem: quantas unidades vão em cada caixa
  unidadesPorCaixa: 6,

  // Etiqueta da bobina mãe (etiquetadora térmica)
  etiqueta: {
    largura: 100,  // mm — largura da etiqueta do rolo
    altura: 60,    // mm — altura da etiqueta do rolo
    dpi: 203,      // resolução da etiquetadora: 203 (mais comum) ou 300
    margem: 3      // mm — borda livre em volta
  }
};
