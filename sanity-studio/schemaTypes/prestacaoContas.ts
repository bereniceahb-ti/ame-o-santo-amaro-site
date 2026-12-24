import {defineType, defineField, defineArrayMember} from 'sanity'
import {BillIcon} from '@sanity/icons'

/**
 * Tipo de conteúdo "Prestação de Contas / Transparência".
 * Cada item publicado vira um cartão no Portal da Transparência, na página do
 * ano e na seção escolhidos. O site cuida do resto: abre a página de um ano
 * novo (2027 em diante) e troca o "Em breve" por link quando chega conteúdo.
 *
 * Visibilidade no site: use os botões "Publish" / "Unpublish" do Studio.
 */
const SECOES = [
  {title: 'Prestação de Contas', value: 'prestacao-de-contas'},
  {title: 'Relatórios e documentos', value: 'relatorios'},
  {title: 'Dados e Impactos', value: 'dados-e-impactos'},
]

const PRIMEIRO_ANO = 2022
const anoAtual = new Date().getFullYear()
const ANOS = Array.from({length: anoAtual + 1 - PRIMEIRO_ANO + 1}, (_, i) => anoAtual + 1 - i)

export const prestacaoContas = defineType({
  name: 'prestacaoContas',
  title: 'Prestação de Contas / Transparência',
  type: 'document',
  icon: BillIcon,
  validation: (rule) =>
    rule.custom((doc) => {
      const d = doc as {documentos?: unknown[]; linkExterno?: string; texto?: unknown[]} | undefined
      if (!d) return true
      return d.documentos?.length || d.linkExterno || d.texto?.length
        ? true
        : 'Inclua pelo menos um documento, um link ou um texto.'
    }),
  fields: [
    defineField({
      name: 'title',
      title: 'Título',
      description: 'Ex.: "Prestação de Contas — Pré-ENEM 2026".',
      type: 'string',
      validation: (rule) => rule.required().error('O título é obrigatório.'),
    }),
    defineField({
      name: 'ano',
      title: 'Ano',
      description: 'Ano a que as contas se referem. Define em qual página o item aparece.',
      type: 'number',
      options: {list: ANOS.map((a) => ({title: String(a), value: a}))},
      initialValue: () => new Date().getFullYear(),
      validation: (rule) => rule.required().error('Escolha o ano.'),
    }),
    defineField({
      name: 'secao',
      title: 'Seção da página',
      type: 'string',
      options: {list: SECOES, layout: 'radio'},
      initialValue: 'prestacao-de-contas',
      validation: (rule) => rule.required().error('Escolha em qual seção o item aparece.'),
    }),
    defineField({
      name: 'resumo',
      title: 'Resumo',
      description: 'Texto curto que aparece no cartão.',
      type: 'text',
      rows: 3,
      validation: (rule) =>
        rule.max(300).warning('Resumos curtos (até 300 caracteres) ficam melhores nos cartões.'),
    }),
    defineField({
      name: 'documentos',
      title: 'Documentos',
      description:
        'Arraste um ou mais arquivos (PDF, Excel ou Word). ATENÇÃO: todo arquivo enviado fica público. Antes de enviar, retire CPF, endereço, telefone, dados bancários e nomes de crianças e adolescentes.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'file',
          options: {accept: '.pdf,.xlsx,.xls,.csv,.docx,.doc'},
          fields: [
            defineField({
              name: 'nome',
              title: 'Nome que aparece no site',
              description: 'Ex.: "Balancete do 1º semestre". Em branco, o site usa o nome do arquivo.',
              type: 'string',
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'linkExterno',
      title: 'Link externo (opcional)',
      description: 'Use quando o documento estiver em outro lugar (ex.: Google Drive).',
      type: 'url',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'texto',
      title: 'Informações completas (opcional)',
      description:
        'Escreva aqui explicações, valores e resultados. O item ganha uma página própria com este texto e os documentos.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            {title: 'Parágrafo', value: 'normal'},
            {title: 'Título 2', value: 'h2'},
            {title: 'Título 3', value: 'h3'},
            {title: 'Citação', value: 'blockquote'},
          ],
          lists: [
            {title: 'Lista', value: 'bullet'},
            {title: 'Lista numerada', value: 'number'},
          ],
          marks: {
            decorators: [
              {title: 'Negrito', value: 'strong'},
              {title: 'Itálico', value: 'em'},
              {title: 'Sublinhado', value: 'underline'},
            ],
            annotations: [
              defineArrayMember({
                name: 'link',
                title: 'Link',
                type: 'object',
                fields: [
                  defineField({
                    name: 'href',
                    title: 'Endereço (URL)',
                    type: 'url',
                    validation: (rule) => rule.uri({scheme: ['http', 'https', 'mailto', 'tel']}),
                  }),
                ],
              }),
            ],
          },
        }),
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({name: 'alt', title: 'Descrição da imagem', type: 'string'}),
            defineField({name: 'caption', title: 'Legenda', type: 'string'}),
          ],
        }),
      ],
    }),
    defineField({
      name: 'publishedAt',
      title: 'Data de publicação',
      description: 'Os itens mais recentes aparecem primeiro.',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (rule) => rule.required(),
    }),
  ],
  orderings: [
    {
      title: 'Ano (mais recente)',
      name: 'anoDesc',
      by: [
        {field: 'ano', direction: 'desc'},
        {field: 'publishedAt', direction: 'desc'},
      ],
    },
  ],
  preview: {
    select: {title: 'title', ano: 'ano', secao: 'secao'},
    prepare({title, ano, secao}) {
      const nome = SECOES.find((s) => s.value === secao)?.title
      return {title, subtitle: [ano, nome].filter(Boolean).join(' · ')}
    },
  },
})
