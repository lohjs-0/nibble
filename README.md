<div align="center">

```
███╗   ██╗██╗██████╗ ██████╗ ██╗     ███████╗
████╗  ██║██║██╔══██╗██╔══██╗██║     ██╔════╝
██╔██╗ ██║██║██████╔╝██████╔╝██║     █████╗  
██║╚██╗██║██║██╔══██╗██╔══██╗██║     ██╔══╝  
██║ ╚████║██║██████╔╝██████╔╝███████╗███████╗
╚═╝  ╚═══╝╚═╝╚═════╝ ╚═════╝ ╚══════╝╚══════╝
```

**Aprenda e calcule subnetting visualmente, direto no navegador.**

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/docs/Web/CSS)
[![License](https://img.shields.io/badge/Licença-MIT-green?style=for-the-badge)](#%EF%B8%8F-licença)

</div>

---

## O que é o Nibble?

<p align="left">
  <img src="/nibble-readme.png" align="right" width="220" style="margin-left: 20px; border-radius: 15px;">
  <div>
  <p>Toolkit de redes IP direto no navegador</p>

  >  Acesse: https://nibble-calc.netlify.app/

  Nibble é uma calculadora completa de endereçamento IP que roda 100% no browser, sem instalação e sem dependências. Calcula sub-redes, divide blocos com VLSM, detecta sobreposições, analisa IPv6 e ainda tem um quiz interativo para testar seus conhecimentos em redes.

  > Um nibble são 4 bits, metade de um byte, a menor unidade com significado em endereçamento IP.

  </div>
</p>

<br clear="right">

---

## ✨ Funcionalidades

| Módulo | Descrição |
|---|---|
| 🧮 **Calculadora** | Calcula rede, broadcast, primeiro/último host, wildcard e total de hosts a partir de um IP + prefixo CIDR |
| 🔀 **VLSM** | Divide um bloco em sub-redes de tamanhos variáveis, ordenadas por demanda |
| ⚠️ **Overlap** | Detecta sobreposição entre dois blocos CIDR |
| 🌐 **IPv6** | Expande e analisa endereços IPv6 com prefixo |
| 📋 **Histórico** | Armazena os cálculos da sessão com exportação em CSV |
| 🧠 **Quiz** | 10 questões aleatórias com resultado, forças/fraquezas e dica de revisão personalizada por tópico |

---

## 🧠 Quiz

- 15 questões no banco, 10 sorteadas por rodada
- Tópicos: IPv4 Básico, Máscaras, RFC 1918, Broadcast, VLSM, IPv6, Divisão de sub-redes, Point-to-Point, Wildcard, Pertencimento
- Resultado final com aproveitamento, maior sequência 🔥, forças, fraquezas e dica de revisão específica por tópico

---

## 📁 Estrutura do projeto

```
Nibble/
├── index.html
├── main.js
└── module/
    ├── calculator.js
    ├── vlsm.js
    ├── overlap.js
    ├── ipv6.js
    ├── history.js
    ├── quiz.js
    └── utils.js
```

---

## 🚀 Como usar

### Localmente

Módulos ES não funcionam abrindo o `index.html` direto — precisa de um servidor HTTP simples.

Com Python:
```bash
python -m http.server 8080
```

Com Node:
```bash
npx serve .
```

Depois acessa `http://localhost:8080`.

### Deploy no Netlify

1. Acessa [netlify.com](https://netlify.com) e faz login
2. Vai em **Sites**
3. Arrasta a pasta do projeto inteira para a área de drop
4. Pronto — URL gerada automaticamente, zero configuração

---

## 🛠️ Stack

```
Frontend  →  HTML + CSS + JavaScript puro (ES Modules)
Build     →  nenhum — zero dependências, zero bundler
Deploy    →  Netlify (drag and drop)
```

---

## 🗺️ Roadmap

- [x] Calculadora CIDR
- [x] VLSM
- [x] Detecção de overlap
- [x] Suporte a IPv6
- [x] Histórico com exportação CSV
- [x] Quiz com resultado detalhado
- [ ] Modo escuro/claro
- [x] Exportação JSON no histórico
- [x] Compartilhar cálculo via URL
- [x] PWA (funcionar offline)

---

## ⚖️ Licença

Distribuído sob a licença MIT. Veja [LICENSE](LICENSE) para mais detalhes.

---

<div align="center">

0100 1110 🤖

**[⬆ Voltar ao topo](#)**

</div>
