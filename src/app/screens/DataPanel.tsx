/* T08 — Configurações: Pastas e dados. Pasta de fundos, pasta "Slides prontos", biblioteca do grupo e dados deste aparelho. */
import { useEffect, useRef, useState } from 'react';
import { Download, FolderOpen, RefreshCw, Upload, Unlock, X, MonitorDown } from 'lucide-react';
import { store } from '../../core/store';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { Checkbox } from '../components/Fields';
import { Banner, Card } from '../components/Layout';
import { useVersion } from '../state';
import { downloadMigrationBackup, exportLibrary, hasMigrationBackup, importFiles } from '../services/library';
import { FS_OK, chooseSaveDir, saveDir } from '../services/generation';
import { forgetSaveDir, fsRequestPerm } from '../../export/folder.js';
import { FUNDOS_SESSION_NOTE } from '../../storage/fundos.js';
import {
  GROUP_PHONE_MSG, dataInfo, fundosAllow, fundosChoose, fundosDrop, fundosInfo, fundosReread, fundosSetAuto, group, groupFolder, groupForget, groupPick, groupReconnect, groupSync,
  install, installApp, refreshDataInfo, sw,
} from '../services/system';

function PermBadge({ on, pending }: { on: boolean; pending?: boolean }) {
  if (pending) return <Badge tone="warning">permissão pendente</Badge>;
  return on ? <Badge tone="success">ligada</Badge> : <Badge>não escolhida</Badge>;
}

export function DataPanel() {
  useVersion();
  const fileRef = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState(false);
  useEffect(() => { hasMigrationBackup().then(setBackup); refreshDataInfo(); }, []);
  const f = fundosInfo();
  const n = (store.state.songs || []).length;
  const gs = groupFolder.status;
  const pending = (f.name && f.perm !== 'granted') || (saveDir.handle && saveDir.perm !== 'granted') || gs === 'sem-permissao';

  const dataCard = (
    <Card title={FS_OK ? 'Seus dados neste computador' : 'Seus dados neste aparelho'}>
      <ul className="m-0 flex list-none flex-col gap-1 p-0 text-body">
        <li>{n} {n === 1 ? 'música' : 'músicas'}{dataInfo.usage ? ' · ' + dataInfo.usage + ' ocupados' : ''}</li>
        <li>{dataInfo.persisted ? 'Protegido contra limpeza do navegador ✓' : 'Sem garantia contra limpeza do navegador: faça o backup de vez em quando.'}</li>
        {sw.controlled && <li>Abre sem internet ✓</li>}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button icon={<Download size={18} aria-hidden />} onClick={exportLibrary}>Exportar backup</Button>
        <Button icon={<Upload size={18} aria-hidden />} onClick={() => fileRef.current?.click()}>Importar</Button>
        {backup && <Button variant="ghost" icon={<Download size={18} aria-hidden />} onClick={downloadMigrationBackup}>Backup da migração</Button>}
        {install.available && <Button variant="ghost" icon={<MonitorDown size={18} aria-hidden />} onClick={installApp}>Instalar o app</Button>}
        <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" multiple className="hidden" tabIndex={-1} aria-hidden
          onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ''; importFiles(files); }} />
      </div>
    </Card>
  );

  /* iPhone e navegadores sem showDirectoryPicker (D-068): fundos só nesta sessão; o grupo passa pelo backup. */
  if (!FS_OK) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <div className="xl:col-span-2"><Banner kind="aviso">Este navegador não grava em pastas. Os vídeos gerados ficam numa lista para salvar em Arquivos.</Banner></div>
        <Card title="Pasta de fundos em vídeo" actions={f.session ? <Badge tone="success">nesta sessão</Badge> : <Badge>não escolhida</Badge>}>
          <p className="m-0 text-body">{f.session ? <>Pasta <b>{f.name}</b> · {f.count} vídeo(s).</> : 'Nenhum vídeo escolhido.'} {FUNDOS_SESSION_NOTE}</p>
          <div className="flex flex-wrap gap-2">
            <Button icon={<FolderOpen size={18} aria-hidden />} onClick={fundosChoose}>{f.session ? 'Trocar' : 'Escolher'}</Button>
            {f.session && <Button variant="ghost" icon={<X size={18} aria-hidden />} onClick={fundosDrop}>Esquecer</Button>}
          </div>
          {f.session && <Checkbox label="Usar vídeos da pasta no “Montar tudo sozinho” e no “Fundo pelo tema”" checked={f.auto} onChange={(e) => fundosSetAuto(e.target.checked)} />}
        </Card>
        <Card title="Biblioteca do grupo" actions={<Badge>só no computador</Badge>}>
          <p className="m-0 text-body">{GROUP_PHONE_MSG}</p>
        </Card>
        {dataCard}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
      {pending && <div className="xl:col-span-2"><Banner kind="permissao">Uma pasta precisa da sua permissão de novo. Toque em “Permitir” no cartão dela.</Banner></div>}
      <Card title="Pasta de fundos em vídeo" actions={<PermBadge on={!!f.name} pending={!!f.name && f.perm !== 'granted'} />}>
        <p className="m-0 text-body">{f.name ? <>Pasta <b>{f.name}</b> · {f.busy ? 'lendo…' : f.count + ' vídeo(s)'}</> : 'Nenhuma pasta escolhida. Escolha uma vez a pasta com os vídeos de fundo (por exemplo, um pacote comprado).'}</p>
        <div className="flex flex-wrap gap-2">
          <Button icon={<FolderOpen size={18} aria-hidden />} onClick={fundosChoose}>{f.name ? 'Trocar' : 'Escolher'}</Button>
          {f.name && f.perm !== 'granted' && <Button variant="primary" icon={<Unlock size={18} aria-hidden />} onClick={fundosAllow}>Permitir</Button>}
          {f.name && <Button variant="ghost" icon={<RefreshCw size={18} aria-hidden />} onClick={fundosReread}>Reler pasta</Button>}
          {f.name && <Button variant="ghost" icon={<X size={18} aria-hidden />} onClick={fundosDrop}>Esquecer</Button>}
        </div>
        {f.name && <Checkbox label="Usar vídeos da pasta no “Montar tudo sozinho” e no “Fundo pelo tema”" checked={f.auto} onChange={(e) => fundosSetAuto(e.target.checked)} />}
      </Card>

      <Card title="Slides prontos" actions={<PermBadge on={!!saveDir.handle} pending={!!saveDir.handle && saveDir.perm !== 'granted'} />}>
        <p className="m-0 text-body">{saveDir.handle ? <>Os vídeos vão para <b>{saveDir.handle.name}</b>, 1 subpasta por música.</> : 'Nenhuma pasta escolhida: os vídeos ficam numa lista para baixar. Crie uma pasta “Slides prontos” dentro de Documentos e escolha-a aqui.'}</p>
        <div className="flex flex-wrap gap-2">
          <Button icon={<FolderOpen size={18} aria-hidden />} onClick={chooseSaveDir}>{saveDir.handle ? 'Trocar' : 'Escolher'}</Button>
          {saveDir.handle && saveDir.perm !== 'granted' && <Button variant="primary" icon={<Unlock size={18} aria-hidden />} onClick={() => fsRequestPerm()}>Permitir</Button>}
          {saveDir.handle && <Button variant="ghost" icon={<X size={18} aria-hidden />} onClick={() => forgetSaveDir()}>Esquecer</Button>}
        </div>
      </Card>

      <Card title="Biblioteca do grupo" actions={<PermBadge on={gs === 'conectada'} pending={gs === 'sem-permissao'} />}>
        <p className="m-0 text-body">
          {gs === 'conectada' ? <>Pasta <b>{groupFolder.name}</b> ligada{group.lastRead ? ' · lida às ' + new Date(group.lastRead).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''}.</>
            : gs === 'sem-permissao' ? <>A pasta <b>{groupFolder.name}</b> precisa de permissão.</>
            : 'Desligada. Escolha uma pasta do Google Drive para computador para dividir as músicas com o grupo.'}
          {group.lastError ? ' · ' + group.lastError : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          {gs !== 'conectada' && <Button icon={<FolderOpen size={18} aria-hidden />} onClick={groupPick}>Escolher pasta do grupo</Button>}
          {gs === 'sem-permissao' && <Button variant="primary" icon={<Unlock size={18} aria-hidden />} onClick={groupReconnect}>Permitir</Button>}
          {gs === 'conectada' && <Button icon={<RefreshCw size={18} aria-hidden />} onClick={groupSync}>Ler a pasta agora</Button>}
          {gs !== 'desligada' && <Button variant="ghost" icon={<X size={18} aria-hidden />} onClick={groupForget}>Esquecer</Button>}
        </div>
      </Card>

      {dataCard}
    </div>
  );
}
