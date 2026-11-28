class Elements {
  constructor(cardsNumber) {
    this.cardsNumber = cardsNumber
    this.playground = document.querySelector('.playground')
    this.cardsIndex = []
    this.doubleIndex()
    this.createCard()

    this.cards = document.querySelectorAll('.card')
    this.attempts = {
      correct: 0,
      wrong: 0,
      click: 0,
    }

    this.modal = document.querySelector('.modal')
    this.modalBtn = document.querySelector('.modal-btn')
    this.wrong = document.querySelector('.wrong')
    this.restartBtn = document.querySelector('.restart-btn')
    this.startBtn = document.querySelector('.start-btn')
    this.timer = document.querySelector('.timer')
    this.modalTime = document.querySelector('.modal-time')

    this.startGame
    this.restartGame()
  }
  

  shuffleIndexes(array) {
    return array.sort(() => Math.floor(Math.random() - 0.3))
  }

  

  doubleIndex() {
    for (let i = 1; i <= this.cardsNumber; i++) {
      i <= this.cardsNumber / 2
        ? this.cardsIndex.push(i)
        : this.cardsIndex.push(i - this.cardsNumber / 2)
    }

    console.log(this.cardsIndex)
  }

createCard() {
  const size = Math.sqrt(this.cardsNumber);

  this.playground.style.setProperty("--grid-size", size);
  this.playground.style.gridTemplateColumns = `repeat(${size}, minmax(0,1fr))`;
  this.playground.style.gridTemplateRows = `repeat(${size}, minmax(0,1fr))`;

  this.shuffleIndexes(this.cardsIndex).forEach((index) => {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.index = index;

    const img = document.createElement("img");
    img.src = `images/icon-${index}.png`;

    card.appendChild(img);
    this.playground.appendChild(card);
  });
}

  selectRandomCard() {
    const randomIndex = (Math.random() * this.cards.lenght)
    return this.cards[randomIndex]
  }

  
startGame() {
  this.startBtn.onclick = () => {
    this.modal.style.cssText = 'visibility: visible; opacity: 1; transition: opacity .5s;';
    const modalContent = this.modal.firstElementChild;
    modalContent.innerHTML =
      "<h4 class='modal-text'>Are you ready to start the game?</h4><div><button class='btn yes-btn'>Yes</button><button class='btn cancel-btn'>Cancel</button></div>";
    modalContent.querySelector('.cancel-btn').onclick = () => {
      this.modal.style.cssText = 'visibility: hidden; opacity: 0; transition: opacity .5s;';
    };
    modalContent.querySelector('.yes-btn').onclick = () => {
      this.modal.style.cssText = 'visibility: hidden; opacity: 0; transition: opacity .5s;';
      
    }
  }
}

  restartGame() {
    this.restartBtn.onclick = () => {
      this.modal.style.cssText = 'visibility: visible; opacity: 1; transition: opacity .5s;'
      const modalContent = this.modal.firstElementChild
      modalContent.innerHTML =
        "<h2 class='modal-text'>Do you want to quit this party?</h2><div><button class='btn yes-btn'>Yes</button><button class='btn cancel-btn'>Cancel</button></div>"
      modalContent.querySelector('.cancel-btn').onclick = () => {
        this.modal.style.cssText = 'visibility: hidden; opacity: 0; transition: opacity .5s;'
      }
      modalContent.querySelector('.yes-btn').onclick = () => {
        location.reload()
      }
    }
  }
}

export default Elements
