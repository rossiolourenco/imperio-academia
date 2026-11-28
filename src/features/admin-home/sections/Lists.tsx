import { useState } from 'react';
import { Card, Image, ImageInput, OrderButtons, TextField, Toggle } from '../components/Controls';
import { field, orderedRecords } from '../types';
import type { Fields } from '../types';
import { move } from './ContentEditors';
import type { EditorProps } from './ContentEditors';

const itemKey = (item: Fields, index: number) => field(item.id) || 'item-' + index;

export function Plans({ content, update, confirm }: EditorProps) {
  const items = orderedRecords(content.planos);
  const [selection, select] = useState<string | null>(null);
  const active = items.findIndex((plan, index) => itemKey(plan, index) === selection);
  const plan = items[active];
  const write = (planos: Fields[]) => update(current => ({ ...current, planos }));
  const reorder = (planos: Fields[]) => write(planos.map((item, ordem) => ({ ...item, ordem })));
  const edit = (changes: Fields) => write(items.map((item, index) => index === active ? { ...item, ...changes } : item));

  return <div className="ah-grid">
    <Card title="Planos cadastrados">
      <button type="button" className="ah-primary" onClick={() => {
        const id = crypto.randomUUID();
        reorder([...items, { id, nome: '', valor: '', beneficios: [], ativo: false, botao_ativo: false }]);
        select(id);
      }}>Novo plano</button>
      {!items.length && <p className="ah-muted">Nenhum plano cadastrado.</p>}
      {items.map((item, index) => <div className="ah-row ah-list-row" key={itemKey(item, index)}>
        <div><strong>{field(item.nome) || 'Novo plano'}</strong>
          <p className="ah-muted">R$ {field(item.valor) || '—'} · {item.ativo === true ? 'Ativo' : 'Inativo'}</p>
        </div>
        <div className="ah-actions">
          <OrderButtons index={index} length={items.length} move={step => {
            if (active >= 0 && !field(items[active].id)) {
              const destination = active === index ? index + step : active === index + step ? index : active;
              select(itemKey(items[active], destination));
            }
            reorder(move(items, index, step));
          }} />
          <button type="button" aria-pressed={active === index} onClick={() => select(itemKey(item, index))}>Editar</button>
          <button type="button" className="ah-danger" onClick={() => confirm('Excluir plano?',
            'A exclusão ficará na edição atual até o rascunho ser salvo e publicado.', () => {
              reorder(items.filter((_, i) => i !== index));
              select(null);
            })}>Excluir</button>
        </div>
      </div>)}
    </Card>
    <Card title="Editar plano">
      {plan ? <>
        <TextField label="Nome do plano" value={plan.nome} change={nome => edit({ nome })} />
        <TextField label="Descrição" multiline value={plan.descricao} change={descricao => edit({ descricao })} />
        <div className="ah-grid">
          <TextField label="Valor (R$)" value={plan.valor} change={valor => edit({ valor })} />
          <TextField label="Período" value={plan.periodo} change={periodo => edit({ periodo })} />
        </div>
        <TextField label="Benefícios (um por linha)" multiline value={Array.isArray(plan.beneficios) ? plan.beneficios.map(field).join('\n') : ''}
          change={beneficios => edit({ beneficios: beneficios.split('\n') })} />
        <TextField label="Link Next Fit" type="url" value={plan.link_nextfit} change={link_nextfit => edit({ link_nextfit })} />
        <Toggle label="Plano ativo" value={plan.ativo} change={ativo => edit({ ativo })} />
        <Toggle label="Plano em destaque" value={plan.destaque} change={destaque => edit({ destaque })} />
        <Toggle label="Botão de matrícula ativo" value={plan.botao_ativo} change={botao_ativo => edit({ botao_ativo })} />
      </> : <p className="ah-muted">Selecione ou crie um plano.</p>}
    </Card>
  </div>;
}

export function Gallery({ content, update, upload, confirm }: EditorProps) {
  const items = orderedRecords(content.galeria);
  const write = (galeria: Fields[]) => update(current => ({ ...current, galeria }));
  const reorder = (galeria: Fields[]) => write(galeria.map((item, ordem) => ({ ...item, ordem })));
  const edit = (index: number, changes: Fields) => write(items.map((item, i) => i === index ? { ...item, ...changes } : item));
  return <Card title="Galeria de fotos">
    <ImageInput label="Enviar nova foto" upload={file => upload(file, media => {
      reorder([...items, { id: crypto.randomUUID(), midia_id: media.id, imagem: media.url, legenda: '', visivel: true }]);
    })} />
    {!items.length && <p className="ah-muted">Nenhuma foto na galeria.</p>}
    {items.map((item, index) => <div className="ah-row ah-gallery-row" key={itemKey(item, index)}>
      <Image value={item.imagem} alt={field(item.legenda) || 'Foto ' + (index + 1)} />
      <div>
        <TextField label={'Legenda da foto ' + (index + 1)} value={item.legenda} change={legenda => edit(index, { legenda })} />
        <Toggle label="Exibir na Home" value={item.visivel !== false} change={visivel => edit(index, { visivel })} />
        <ImageInput label="Substituir imagem" upload={file => upload(file, media => edit(index, { imagem: media.url, midia_id: media.id }))} />
        <div className="ah-actions">
          <OrderButtons index={index} length={items.length} move={step => reorder(move(items, index, step))} />
          <button type="button" className="ah-danger" onClick={() => confirm('Remover foto?',
            'A foto será retirada da galeria na edição atual.', () => reorder(items.filter((_, i) => i !== index)))}>Remover</button>
        </div>
      </div>
    </div>)}
  </Card>;
}
