# Malha de tráfego para simulador de ônibus urbano

Vista em planta de um corredor de duas linhas, rodando o mesmo cenário em dois modos:
com a malha de tráfego carregada e sem ela.

A malha é o conjunto de dados que fica por baixo da geometria da rua: faixas paralelas,
baías de ponto, linhas de retenção, travessias e zonas de ultrapassagem. Os seis
comportamentos de IA do escopo dependem desses dados, não do veículo.

- Carros mudam de faixa para desviar do ônibus parado
- Ônibus encosta na baía e depois retoma a faixa
- Ônibus da IA ultrapassa o veículo do jogador
- Pedestres respeitam o semáforo
- Pedestres esperam a passagem onde não há sinalização
- Ônibus para no ponto de troca de turno

Controles: densidade de veículos, hora do dia com ciclo dia e noite, chuva, e um overlay
que mostra a própria malha por cima do cenário.

## Rodar

    npm install
    npm run dev

## Build estático

    PAGES=1 npm run build

Next.js 15 App Router, React 19, TypeScript. Sem backend. Poppins auto-hospedada via
next/font/local. Os dados são inventados e servem apenas para ilustrar o comportamento.
