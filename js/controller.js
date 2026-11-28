import Elements from './elements.js';

class Controller {
  constructor(cardsNumber) {
    this.elements = new Elements(cardsNumber);
    this.prevCard = null;
    this.startClock = true;
    this.time = null;

    
    this.audioClick = new Audio('sounds/page-flip-47177.mp3'); 
    this.audioMatch = new Audio('winner-game-sound-404167.mp3');     
    this.audioNoMatch = new Audio('win.mp3');      
    this.audioGameOver = new Audio('game-over-classic-206486.mp3'); 

    this.clickCard();
  }

  clickCard() {
    const { attempts, cards } = this.elements;

    cards.forEach((card) => {
      card.addEventListener('click', () => {
        if (card.classList.contains('change') || card.classList.contains('stop')) return;

        
        this.audioClick.currentTime = 0;
        this.audioClick.play();

        if (this.startClock) this.setTime();
        attempts.click++;
        card.classList.add('change');

        if (attempts.click === 2) {
          cards.forEach((c) => c.classList.add('pause'));
          setTimeout(() => cards.forEach((c) => c.classList.remove('pause')), 1000);

          if (this.prevCard.dataset.index === card.dataset.index) {
            
            attempts.correct++;
            card.classList.add('stop');
            this.prevCard.classList.add('stop');

            this.audioMatch.currentTime = 0;
            this.audioMatch.play();
          } else {
            // ❌ Wrong match
            attempts.wrong++;
            setTimeout(() => {
              card.classList.remove('change');
              this.prevCard.classList.remove('change');
            }, 1000);

            this.audioNoMatch.currentTime = 0;
            this.audioNoMatch.play();
          }

          attempts.click = 0;
          this.endGame(attempts);
        } else {
          this.prevCard = card;
        }

        this.startClock = false;
      });
    });
  }

  endGame({ correct }) {
    const { cardsNumber, modal, modalBtn, wrong, attempts, timer, modalTime } = this.elements;

    if (correct === cardsNumber / 2) {
      this.startClock = true;
      this.stopTime();

      // Show modal
      modal.style.cssText = 'visibility: visible; opacity: 1;';

      // Clone timer inside modal
      const timerClone = timer.cloneNode(true);
      modalTime.append(timerClone);

      // Show wrong attempts
      wrong.textContent = attempts.wrong;

      // Pause background music if exists
      const bgMusic = document.getElementById('backgroundMusic');
      if (bgMusic) bgMusic.pause();

      // 🔊 Play Game Over sound after 200ms for smoothness
      setTimeout(() => {
        this.audioGameOver.currentTime = 0;
        this.audioGameOver.play();
      }, 200);

      // Restart button
      modalBtn.onclick = () => location.reload();
    }
  }

  setTime() {
    let int = 1;
    const { timer } = this.elements;

    this.time = setInterval(() => {
      const seconds = int % 60;
      const minutes = Math.floor(int / 60);
      timer.children[1].innerHTML = seconds > 9 ? seconds : `0${seconds}`;
      timer.children[0].innerHTML = minutes > 9 ? minutes : `0${minutes}`;
      int++;
    }, 1000);
  }

  stopTime() {
    clearInterval(this.time);
  }
}

export default Controller;
