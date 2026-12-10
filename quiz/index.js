const quizQuestion = [
    {
    question: "Chemical symbol for water",
    options: ["H2O", "O2", "CO2", "NaCl"],
    correctAnswer: "H2O"
    },
    {
    question: "Which planet is closest to the Sun?",
    options: ["Venus", "Earth", "Mercury", "Mars"],
    correctAnswer: "Mercury"
    },
    {
    question: "Which gas is released by plants during photosynthesis?",
    options: ["Carbon dioxide", "Nitrogen", "Oxygen", "Hydrogen"],
    correctAnswer: "Oxygen"
  },
  {
    question: "What is the hardest natural substance on Earth?",
    options: ["Gold", "Diamond", "Iron", "Quartz"],
    correctAnswer: "Diamond"
  },
  {
    question: "How many bones are in an adult human body?",
    options: ["180", "196", "206", "212"],
    correctAnswer: "206"
  },
  {
    question: "What is the most abundant gas in Earth's atmosphere?",
    options: ["Oxygen", "Carbon dioxide", "Argon", "Nitrogen"],
    correctAnswer: "Nitrogen"
  },
  {
    question: "What is the boiling point of water at sea level (°C)?",
    options: ["90°C", "100°C", "110°C", "120°C"],
    correctAnswer: "100°C"
  },
  {
    question: "Which planet is known as the Red Planet?",
    options: ["Jupiter", "Venus", "Saturn", "Mars"],
    correctAnswer: "Mars"
  },
  {
    question: "What is the largest organ in the human body?",
    options: ["Heart", "Liver", "Skin", "Lungs"],
    correctAnswer: "Skin"
  },
  {
    question: "Which gas is commonly used to make party balloons float?",
    options: ["Oxygen", "Helium", "Hydrogen", "Carbon dioxide"],
    correctAnswer: "Helium"
  }
];

const questionNumberEL  = document.getElementById("question-number");
const totalQuestionsEL = document.getElementById("total-questions");
const questionTextEL = document.getElementById("question-text");
const optionLabels = document.querySelectorAll(".option");
const optionsForm = document.querySelector(".options");
const nextButton = document.querySelector(".next-button");


class Quiz {
    constructor(questions) {
        this.questions = questions;
        this.currentQuestionIndex = 0;
        this.score = 0;
    }
    getCurrentQuestion(){
        this.question = this.questions[this.currentQuestionIndex];
        return this.question;

    }
    getCorrectAnswer(){
        this.correctAnswer = this.questions[this.currentQuestionIndex].correctAnswer;
        return this.correctAnswer;
    }


}  

const quiz = new Quiz(quizQuestion);


function showQuestion(){
    const currentQuestion = quiz.getCurrentQuestion();

    questionNumberEL.textContent = quiz.currentQuestionIndex + 1;
    totalQuestionsEL.textContent = quiz.questions.length;
    questionTextEL.textContent = currentQuestion.question;

    optionLabels.forEach((label, index) => {
        const input = label.querySelector('input[type="radio"]');
        const span = label.querySelector('span:last-of-type')

        input.value = currentQuestion.options[index];
        input.checked = false;
        span.textContent = currentQuestion.options[index];
    });
    nextButton.disabled = true;
}

optionsForm.addEventListener("change", () => {
    nextButton.disabled = false;
});

nextButton.addEventListener("click", () => {
    const selected = optionsForm.querySelector('input[name="answer"]:checked');
    if (selected && selected.value === quiz.getCorrectAnswer()) {
        quiz.score++;
    }
    quiz.currentQuestionIndex++;
    if (quiz.currentQuestionIndex < quiz.questions.length) {
        showQuestion();
    } else {
        alert(`Quiz completed! Your score: ${quiz.score}/${quiz.questions.length}`);
    }
})

showQuestion();