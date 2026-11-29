/* T10 — Ajuda e diagnóstico: tópicos curtos e o diagnóstico do PC (o mesmo relatório da v51). */
import { Copy, Play, Search } from 'lucide-react';
import { Button, FOCUS_RING } from '../components/Button';
import { Card } from '../components/Layout';
import { setUi, ui, useVersion } from '../state';
import { copyText, diag, diagProblems, runPcDiagnostic } from '../services/system';
import { stripAccents } from '../../core/util';
import { useState } from 'react';

const TOPICS: { t: string; p: string }[] = [
  { t: 'Como funciona', p: 'O app cria 1 vídeo MP4 animado para cada slide da letra. Prepare a música em 3 passos: Letra, Visual e Gerar. Depois, use cada MP4 como fundo de 1 slide no Holyrics.' },
  { t: 'Buscar e colar a letra', p: 'No passo Letra, digite o nome da música e toque em Buscar. O app procura em 3 fontes (LRCLIB, lyrics.ovh e, com a sua chave, Vagalume). Se nenhuma letra servir, busque no Google, copie a letra e toque em Colar letra. Deixe uma linha vazia entre as estrofes.' },
  { t: 'Destacar uma palavra em cursiva', p: 'Envolva a palavra com asteriscos, por exemplo: Porque Ele *vive*. Sem asteriscos, a linha fica inteira em negrito.' },
  { t: 'Dividir ou montar tudo sozinho', p: '“Dividir em slides” só separa os versos. “Montar tudo sozinho” também marca o refrão, escolhe o fundo pelo tema e ajusta o tamanho das palavras. O botão Desfazer volta.' },
  { t: 'Fundos', p: 'No passo Visual, escolha o fundo da música: uma das 17 cenas animadas, um vídeo da sua pasta de fundos, uma imagem (do computador ou da internet) ou uma cor. Cada slide pode ter um fundo próprio no painel Avançado.' },
  { t: 'Painel Avançado do slide', p: 'Ajusta só 1 slide: fonte de cada linha, tamanho, posição, animação, efeito, fundo e entrada das linhas. Os campos começam em “Igual à música”. O botão “Voltar ao padrão da música” desfaz as exceções.' },
  { t: 'Gerar os vídeos', p: 'No passo Gerar, escolha uma vez a pasta “Slides prontos”. Cada música vira uma subpasta. Sem pasta, os vídeos ficam numa lista para baixar ou num ZIP. Durante a geração, o resto do app continua funcionando, e o botão Cancelar para a geração.' },
  { t: 'Gerar só os slides alterados', p: 'Depois da primeira geração, o app marca os slides “gerado” e “alterado”. Toque em “Só os alterados” para gerar de novo só o que mudou.' },
  { t: 'Modelo da igreja e telão', p: 'Em Configurações → Modelo da igreja, o responsável pela mídia define as fontes, as cores, a animação, o fundo padrão, o logo, a resolução do telão e a área segura. Toda música nova recebe o modelo.' },
  { t: 'Biblioteca do grupo e backup', p: 'Em Configurações → Pastas e dados, escolha uma pasta do Google Drive para dividir as músicas com o grupo. Faça o backup da biblioteca de vez em quando (Exportar backup).' },
  { t: 'Sem internet', p: 'Depois da primeira visita, o app abre sem internet. Só a busca de letra e a busca de imagem precisam de internet.' },
];

export function HelpScreen() {
  useVersion();
  const [q, setQ] = useState('');
  const k = stripAccents(q).toLowerCase().trim();
  const topics = TOPICS.filter((x) => !k || stripAccents(x.t + ' ' + x.p).toLowerCase().indexOf(k) >= 0);
  const problems = diag.report ? diagProblems(diag.report) : [];
  return (
    <div className="flex flex-col gap-6 px-4 py-4 md:px-8 md:py-6">
      <h1 className="m-0 text-display">Ajuda</h1>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <div className="flex flex-col gap-3">
          <div className="relative max-w-md">
            <Search aria-hidden size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <label htmlFor="busca-ajuda" className="sr-only">Buscar na ajuda</label>
            <input id="busca-ajuda" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar na ajuda"
              className={'h-10 w-full rounded-field border border-line bg-elevated pr-3 pl-9 text-ink placeholder:text-muted ' + FOCUS_RING} />
          </div>
          {topics.length === 0 && <p className="m-0 text-muted">Nenhum tópico com “{q}”.</p>}
          {topics.map((x) => (
            <details key={x.t} className="rounded-card border border-line bg-surface px-4 py-3">
              <summary className={'cursor-pointer rounded-field font-semibold ' + FOCUS_RING}>{x.t}</summary>
              <p className="mt-2 mb-0 text-body text-muted">{x.p}</p>
            </details>
          ))}
        </div>
        <Card title="Diagnóstico deste PC">
          <p className="m-0 text-small text-muted">Mede a placa de vídeo, o gravador H.264, as cenas animadas e uma gravação de teste. Leva cerca de 1 minuto.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<Play size={18} aria-hidden />} loading={diag.running} onClick={runPcDiagnostic}>Executar diagnóstico</Button>
            <Button icon={<Copy size={18} aria-hidden />} disabled={!diag.report} onClick={() => copyText(diag.report, 'Relatório copiado.')}>Copiar relatório</Button>
          </div>
          {diag.status && <p className="m-0 text-small" role="status">{diag.status}</p>}
          {diag.report && !diag.running && (
            problems.length ? (
              <div className="flex flex-col gap-1">
                <b className="text-danger">Com problemas:</b>
                <ul className="m-0 pl-5 text-small">{problems.map((l, i) => <li key={i}>{l}</li>)}</ul>
                <p className="m-0 text-small text-muted">Copie o relatório e mande ao responsável pela mídia (ou cole no chat com o Claude).</p>
              </div>
            ) : <p className="m-0 font-semibold text-success">Sem problemas encontrados.</p>
          )}
          {diag.report && (
            <>
              <label htmlFor="relatorio" className="text-small font-semibold text-muted">Relatório</label>
              <textarea id="relatorio" readOnly value={diag.report} rows={12} className={'w-full rounded-field border border-line bg-elevated p-2 font-mono text-[12px] text-ink ' + FOCUS_RING} />
            </>
          )}
        </Card>
      </div>
      <p className="m-0 text-small text-muted">Precisa mudar o visual padrão? <button type="button" onClick={() => setUi({ route: 'settings', settingsTab: 'modelo' })} className={'rounded-field font-semibold text-accent underline ' + FOCUS_RING}>Abrir o Modelo da igreja</button>{ui.online ? '' : ' · Sem internet agora.'}</p>
    </div>
  );
}
