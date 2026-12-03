// Tudo o que muda sem mexer no código fica aqui.
// Link vazio abre o aviso "No momento não está disponível". Preço null esconde o preço.
// liberarExtras: true abre os order bumps para todo mundo (modo de validação).
// Para liberar um extra por link: .../?liberar=exercicios,flashcards,simulados
window.APP_CONFIG = {
  nome: 'Mapas Mentais de Alemão',          // PROVISÓRIO: nome final do kit
  titulo: '+300 Mapas Mentais de Alemão',
  linha: 'Do primeiro “Hallo” ao B2: um tema por mapa, com pronúncia para brasileiro.',
  aviso: 'Estamos passando por atualização. Em algumas horas você vai receber todos os acessos.',
  moeda: 'BRL', localidade: 'pt-BR', liberarExtras: false,

  // Bônus que vêm com o kit. arquivo: caminho do PDF em files/bonus/ (vazio = em atualização)
  bonus: [
    { id: 'pronuncia', titulo: 'Guia de Pronúncia para Brasileiros', detalhe: 'Os sons do alemão do jeito que a gente fala', arquivo: '' },
    { id: 'frases',    titulo: '300 Frases de Sobrevivência',        detalhe: 'Para viagem, trabalho e dia a dia',           arquivo: '' },
    { id: 'verbos',    titulo: 'Os 120 Verbos Mais Usados',          detalhe: 'Com conjugação e frase de exemplo',           arquivo: '' },
    { id: 'tabelas',   titulo: 'Tabelas de Bolso',                   detalhe: 'der · die · das e os 4 casos numa folha',     arquivo: '' },
    { id: 'plano',     titulo: 'Plano de Estudos de 15 Minutos',     detalhe: 'O que estudar em cada dia da semana',         arquivo: '' }
  ],

  // Order bumps: aparecem com cadeado até serem liberados. link = checkout do produto.
  extras: [
    { id: 'exercicios', titulo: 'Caderno de Exercícios com Gabarito', detalhe: 'Pratique cada mapa do A1 ao B1', preco: null, anterior: null, link: '', arquivo: '' },
    { id: 'flashcards', titulo: 'Flashcards: 500 Palavras com Artigo', detalhe: 'Para imprimir, recortar e decorar o gênero', preco: null, anterior: null, link: '', arquivo: '' },
    { id: 'simulados',  titulo: 'Simulados de Prova A1 e A2',          detalhe: 'Treine no formato das provas oficiais', preco: null, anterior: null, link: '', arquivo: '' }
  ]
};
