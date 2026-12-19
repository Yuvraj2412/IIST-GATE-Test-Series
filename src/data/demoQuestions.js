/**
 * Sample GATE 2027 Demo Mock Tests (ECE · Pack 1 · Test 1 & Test 2)
 * Covers General Aptitude + Core ECE across MCQ_SINGLE, MCQ_MULTIPLE (MSQ), and NUMERICAL (NAT)
 * with realistic GATE marking rules (+1/-1/3, +2/-2/3, MSQ 0 neg, NAT range tolerance)
 * and full step-by-step worked solutions.
 */
export const DEMO_ECE_QUESTIONS = [
  // ---- GENERAL APTITUDE (4 questions: 6 marks) ----
  {
    questionId: "ECE-P1-T1-GA01",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "aptitude",
    type: "MCQ_SINGLE",
    questionText:
      "A spacecraft accelerates uniformly from rest and covers $180\\,\\text{m}$ in the first $6\\,\\text{s}$. What is its speed at the end of $6\\,\\text{s}$?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$30\\,\\text{m/s}$", optionImage: "" },
      { optionId: "b", optionText: "$60\\,\\text{m/s}$", optionImage: "" },
      { optionId: "c", optionText: "$45\\,\\text{m/s}$", optionImage: "" },
      { optionId: "d", optionText: "$90\\,\\text{m/s}$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      "Since the spacecraft starts from rest ($u = 0$), displacement is $s = \\frac{1}{2} a t^2$. Substituting $s = 180\\,\\text{m}$ and $t = 6\\,\\text{s}$ gives $180 = \\frac{1}{2} a (36) \\Rightarrow a = 10\\,\\text{m/s}^2$. Therefore, final speed $v = u + at = 0 + 10 \\times 6 = 60\\,\\text{m/s}$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T1-GA02",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "aptitude",
    type: "MCQ_SINGLE",
    questionText:
      'Choose the word that is most nearly OPPOSITE in meaning to the word "MITIGATE":',
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "Alleviate", optionImage: "" },
      { optionId: "b", optionText: "Exacerbate", optionImage: "" },
      { optionId: "c", optionText: "Assuage", optionImage: "" },
      { optionId: "d", optionText: "Moderate", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      '"Mitigate" means to make less severe, serious, or painful. "Alleviate", "Assuage", and "Moderate" are synonyms. "Exacerbate" means to make a problem or negative situation worse — the direct antonym. Correct option: **(b)**.',
  },
  {
    questionId: "ECE-P1-T1-GA03",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "aptitude",
    type: "MCQ_SINGLE",
    questionText:
      "If $\\log_2(x) + \\log_2(x - 6) = 4$, what is the real value of $x$?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$4$", optionImage: "" },
      { optionId: "b", optionText: "$6$", optionImage: "" },
      { optionId: "c", optionText: "$8$", optionImage: "" },
      { optionId: "d", optionText: "$10$", optionImage: "" },
    ],
    correctAnswers: ["c"],
    marks: 2,
    negativeMarks: 0.67,
    difficulty: "medium",
    solution:
      "Combining logarithms: $\\log_2[x(x - 6)] = 4 \\Rightarrow x(x - 6) = 2^4 = 16 \\Rightarrow x^2 - 6x - 16 = 0 \\Rightarrow (x - 8)(x + 2) = 0$. Since the domain of $\\log_2(x - 6)$ requires $x > 6$, we reject $x = -2$ and obtain $x = 8$. Correct option: **(c)**.",
  },
  {
    questionId: "ECE-P1-T1-GA04",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "aptitude",
    type: "NUMERICAL",
    questionText:
      "A fair six-sided die is rolled twice independently. The probability that the sum of the two outcomes is strictly greater than $9$ is $p$. Enter the value of $p$ rounded to two decimal places (e.g., $0.17$).",
    diagramLink: null,
    options: [],
    correctAnswers: ["0.16-0.18"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "Total equally likely outcomes = $6 \\times 6 = 36$. Sums strictly greater than $9$ are $10, 11, 12$: $(4,6), (5,5), (6,4), (5,6), (6,5), (6,6)$ — a total of $6$ favorable outcomes. Hence $p = \\frac{6}{36} = \\frac{1}{6} \\approx 0.1667 \\approx 0.17$.",
  },

  // ---- CORE ECE SUBJECT (8 questions: 14 marks) ----
  {
    questionId: "ECE-P1-T1-EC01",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "For an ideal operational amplifier configured as a non-inverting amplifier with input resistor $R_1 = 2\\,\\text{k}\\Omega$ and feedback resistor $R_f = 18\\,\\text{k}\\Omega$, the closed-loop voltage gain $A_v$ is:",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$9$", optionImage: "" },
      { optionId: "b", optionText: "$10$", optionImage: "" },
      { optionId: "c", optionText: "$-9$", optionImage: "" },
      { optionId: "d", optionText: "$11$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      "For an ideal non-inverting op-amp amplifier, closed-loop gain is $A_v = 1 + \\dfrac{R_f}{R_1} = 1 + \\dfrac{18\\,\\text{k}\\Omega}{2\\,\\text{k}\\Omega} = 1 + 9 = 10$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T1-EC02",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "The Nyquist sampling rate for the continuous-time signal $x(t) = 4\\cos(200\\pi t) + 3\\sin(500\\pi t)$ is:",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$250\\,\\text{Hz}$", optionImage: "" },
      { optionId: "b", optionText: "$500\\,\\text{Hz}$", optionImage: "" },
      { optionId: "c", optionText: "$700\\,\\text{Hz}$", optionImage: "" },
      { optionId: "d", optionText: "$1000\\,\\text{Hz}$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      "The frequency components are $f_1 = \\frac{200\\pi}{2\\pi} = 100\\,\\text{Hz}$ and $f_2 = \\frac{500\\pi}{2\\pi} = 250\\,\\text{Hz}$. The maximum frequency is $f_m = \\max(100, 250) = 250\\,\\text{Hz}$. The Nyquist rate is $f_N = 2 f_m = 500\\,\\text{Hz}$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T1-EC03",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "A unity negative feedback control system has open-loop transfer function $G(s) = \\dfrac{K}{s(s+4)}$. For the closed-loop system to have a damping ratio $\\zeta = 0.5$, the value of gain $K$ must be:",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$4$", optionImage: "" },
      { optionId: "b", optionText: "$8$", optionImage: "" },
      { optionId: "c", optionText: "$16$", optionImage: "" },
      { optionId: "d", optionText: "$32$", optionImage: "" },
    ],
    correctAnswers: ["c"],
    marks: 2,
    negativeMarks: 0.67,
    difficulty: "medium",
    solution:
      "The closed-loop characteristic equation is $1 + G(s) = 0 \\Rightarrow s^2 + 4s + K = 0$. Comparing with $s^2 + 2\\zeta\\omega_n s + \\omega_n^2 = 0$: $\\omega_n = \\sqrt{K}$ and $2\\zeta\\omega_n = 4$. For $\\zeta = 0.5$, $2(0.5)\\sqrt{K} = 4 \\Rightarrow \\sqrt{K} = 4 \\Rightarrow K = 16$. Correct option: **(c)**.",
  },
  {
    questionId: "ECE-P1-T1-EC04",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "A lossless transmission line has characteristic impedance $Z_0 = 50\\,\\Omega$ and is terminated in a pure resistive load $Z_L = 150\\,\\Omega$. What is the Voltage Standing Wave Ratio (VSWR) on the line?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$1.5$", optionImage: "" },
      { optionId: "b", optionText: "$2.0$", optionImage: "" },
      { optionId: "c", optionText: "$3.0$", optionImage: "" },
      { optionId: "d", optionText: "$4.0$", optionImage: "" },
    ],
    correctAnswers: ["c"],
    marks: 2,
    negativeMarks: 0.67,
    difficulty: "medium",
    solution:
      "Reflection coefficient $\\Gamma = \\dfrac{Z_L - Z_0}{Z_L + Z_0} = \\dfrac{150 - 50}{150 + 50} = 0.5$. Thus $\\text{VSWR} = \\dfrac{1 + |\\Gamma|}{1 - |\\Gamma|} = \\dfrac{1 + 0.5}{1 - 0.5} = 3.0$ (equivalently $Z_L / Z_0 = 150/50 = 3$ for pure resistive $Z_L > Z_0$). Correct option: **(c)**.",
  },
  {
    questionId: "ECE-P1-T1-EC05",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "MCQ_MULTIPLE",
    questionText:
      "[MSQ — Select ALL correct statements] Which of the following properties hold for a causal, stable, linear time-invariant (LTI) continuous-time system with rational transfer function $H(s)$?",
    diagramLink: null,
    options: [
      {
        optionId: "a",
        optionText:
          "All poles of $H(s)$ lie strictly in the open left half of the $s$-plane ($\\operatorname{Re}(s) < 0$).",
        optionImage: "",
      },
      {
        optionId: "b",
        optionText: "The Region of Convergence (ROC) includes the entire imaginary axis $j\\omega$.",
        optionImage: "",
      },
      {
        optionId: "c",
        optionText: "All zeros of $H(s)$ must lie in the open left half of the $s$-plane.",
        optionImage: "",
      },
      {
        optionId: "d",
        optionText:
          "The impulse response $h(t)$ is absolutely integrable: $\\int_{-\\infty}^{\\infty} |h(t)|\\,dt < \\infty$.",
        optionImage: "",
      },
    ],
    correctAnswers: ["a", "b", "d"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "For a causal BIBO-stable rational LTI system: (a) True — all poles must have $\\operatorname{Re}(p) < 0$; (b) True — stability requires the ROC to contain the $j\\omega$-axis; (c) False — zeros may lie anywhere in the $s$-plane (non-minimum-phase systems can still be causal & stable); (d) True — absolute integrability of $h(t)$ is necessary and sufficient for BIBO stability. Correct options: **(a, b, d)**.",
  },
  {
    questionId: "ECE-P1-T1-EC06",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "MCQ_MULTIPLE",
    questionText:
      "[MSQ — Select ALL correct options] Which of the following Boolean expressions are logically equivalent to $F(A, B, C) = A\\overline{B} + AB + \\overline{A}B$?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$A + B$", optionImage: "" },
      { optionId: "b", optionText: "$\\overline{\\overline{A} \\cdot \\overline{B}}$", optionImage: "" },
      { optionId: "c", optionText: "$A \\oplus B$", optionImage: "" },
      { optionId: "d", optionText: "$A + \\overline{A}B$", optionImage: "" },
    ],
    correctAnswers: ["a", "b", "d"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "Simplify $F = A(\\overline{B} + B) + \\overline{A}B = A + \\overline{A}B = A + B$ (by absorption law). By De Morgan's theorem, $\\overline{\\overline{A}\\cdot\\overline{B}} = A + B$, so (a), (b), and (d) are equivalent to $A + B$. Option (c) $A \\oplus B$ equals $0$ when $A=B=1$, so it is not equivalent. Correct options: **(a, b, d)**.",
  },
  {
    questionId: "ECE-P1-T1-EC07",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "NUMERICAL",
    questionText:
      "In a silicon $p$-$n$ junction diode at room temperature ($V_T = 26\\,\\text{mV}$, ideality factor $\\eta = 1$), the forward bias current is $I_D = 1.3\\,\\text{mA}$. Calculate the small-signal dynamic resistance $r_d$ of the diode in $\\Omega$ (exact integer).",
    diagramLink: null,
    options: [],
    correctAnswers: ["19.5-20.5"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "Small-signal forward dynamic resistance of a diode is $r_d = \\dfrac{\\eta V_T}{I_D} = \\dfrac{1 \\times 26\\,\\text{mV}}{1.3\\,\\text{mA}} = 20\\,\\Omega$.",
  },
  {
    questionId: "ECE-P1-T1-EC08",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 1",
    section: "subject",
    type: "NUMERICAL",
    questionText:
      "An additive white Gaussian noise (AWGN) channel has bandwidth $B = 4\\,\\text{kHz}$ and signal-to-noise ratio $\\text{SNR} = 15$ (linear ratio). Compute the Shannon channel capacity $C$ in $\\text{kbps}$ (integer).",
    diagramLink: null,
    options: [],
    correctAnswers: ["15.9-16.1"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "hard",
    solution:
      "By the Shannon-Hartley theorem, $C = B \\log_2(1 + \\text{SNR}) = 4\\,\\text{kHz} \\times \\log_2(1 + 15) = 4 \\times \\log_2(16) = 4 \\times 4 = 16\\,\\text{kbps}$.",
  },
];

/**
 * Second Practice Mock Test (ECE · Pack 1 · Test 2) — fresh set for testing the full user CBT flow.
 */
export const DEMO_ECE_TEST2_QUESTIONS = [
  // ---- GENERAL APTITUDE (4 questions: 6 marks) ----
  {
    questionId: "ECE-P1-T2-GA01",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "aptitude",
    type: "MCQ_SINGLE",
    questionText:
      "A train $150\\,\\text{m}$ long passes a stationary pole in $6\\,\\text{s}$. What is its speed in $\\text{km/h}$?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$72\\,\\text{km/h}$", optionImage: "" },
      { optionId: "b", optionText: "$80\\,\\text{km/h}$", optionImage: "" },
      { optionId: "c", optionText: "$90\\,\\text{km/h}$", optionImage: "" },
      { optionId: "d", optionText: "$108\\,\\text{km/h}$", optionImage: "" },
    ],
    correctAnswers: ["c"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      "Speed in $\\text{m/s}$ is $v = \\frac{150}{6} = 25\\,\\text{m/s}$. Converting to $\\text{km/h}$: $25 \\times \\frac{18}{5} = 90\\,\\text{km/h}$. Correct option: **(c)**.",
  },
  {
    questionId: "ECE-P1-T2-GA02",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "aptitude",
    type: "MCQ_SINGLE",
    questionText:
      "If $3^{2x-1} = 27^x / 9$, what is the value of $x$?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$0$", optionImage: "" },
      { optionId: "b", optionText: "$1$", optionImage: "" },
      { optionId: "c", optionText: "$2$", optionImage: "" },
      { optionId: "d", optionText: "$3$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      "Rewrite every base as $3$: $3^{2x-1} = 3^{3x} / 3^2 = 3^{3x-2}$. Equating exponents: $2x - 1 = 3x - 2 \\Rightarrow x = 1$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T2-GA03",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "aptitude",
    type: "MCQ_SINGLE",
    questionText:
      "In how many distinct ways can the letters of the word \"GATE\" be arranged such that the two vowels (A and E) are always adjacent?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$6$", optionImage: "" },
      { optionId: "b", optionText: "$12$", optionImage: "" },
      { optionId: "c", optionText: "$18$", optionImage: "" },
      { optionId: "d", optionText: "$24$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 2,
    negativeMarks: 0.67,
    difficulty: "medium",
    solution:
      "Treat the adjacent vowel block (AE) as a single unit alongside G and T: $3$ units can be permuted in $3! = 6$ ways. The two vowels inside the block can be ordered in $2! = 2$ ways (AE or EA). Total = $6 \\times 2 = 12$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T2-GA04",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "aptitude",
    type: "NUMERICAL",
    questionText:
      "The average of five consecutive odd integers is $25$. What is the largest of these five integers?",
    diagramLink: null,
    options: [],
    correctAnswers: ["29"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "easy",
    solution:
      "For an odd number of consecutive arithmetic terms, the average equals the middle term ($25$). The five consecutive odd integers are $21, 23, 25, 27, 29$. Hence the largest integer is $29$.",
  },

  // ---- CORE ECE SUBJECT (8 questions: 14 marks) ----
  {
    questionId: "ECE-P1-T2-EC01",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "A $10\\,\\text{V}$ DC source with internal resistance $R_s = 2\\,\\Omega$ drives a variable resistive load $R_L$. The maximum power delivered to $R_L$ is:",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$10.0\\,\\text{W}$", optionImage: "" },
      { optionId: "b", optionText: "$12.5\\,\\text{W}$", optionImage: "" },
      { optionId: "c", optionText: "$25.0\\,\\text{W}$", optionImage: "" },
      { optionId: "d", optionText: "$50.0\\,\\text{W}$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      "By the Maximum Power Transfer Theorem, maximum power occurs when $R_L = R_s = 2\\,\\Omega$, giving $P_{\\max} = \\dfrac{V_s^2}{4 R_s} = \\dfrac{10^2}{4 \\times 2} = \\dfrac{100}{8} = 12.5\\,\\text{W}$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T2-EC02",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "The 2's complement representation of the signed decimal integer $-12$ in an $8$-bit binary system is:",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$11110011$", optionImage: "" },
      { optionId: "b", optionText: "$11110100$", optionImage: "" },
      { optionId: "c", optionText: "$10001100$", optionImage: "" },
      { optionId: "d", optionText: "$11110101$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 1,
    negativeMarks: 0.33,
    difficulty: "easy",
    solution:
      "$+12$ in 8-bit binary is $00001100$. Taking 1's complement gives $11110011$. Adding $1$ yields $11110100$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T2-EC03",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "The Laplace transform of the causal signal $x(t) = e^{-3t} u(t)$ is:",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$\\dfrac{1}{s - 3}, \\operatorname{Re}(s) > 3$", optionImage: "" },
      { optionId: "b", optionText: "$\\dfrac{1}{s + 3}, \\operatorname{Re}(s) > -3$", optionImage: "" },
      { optionId: "c", optionText: "$\\dfrac{3}{s + 3}, \\operatorname{Re}(s) > -3$", optionImage: "" },
      { optionId: "d", optionText: "$\\dfrac{1}{s + 3}, \\operatorname{Re}(s) < -3$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 2,
    negativeMarks: 0.67,
    difficulty: "easy",
    solution:
      "$X(s) = \\int_0^{\\infty} e^{-(s+3)t}\\,dt = \\dfrac{1}{s+3}$, which converges when $\\operatorname{Re}(s + 3) > 0 \\Rightarrow \\operatorname{Re}(s) > -3$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T2-EC04",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "MCQ_SINGLE",
    questionText:
      "The eigenvalues of the $2 \\times 2$ matrix $A = \\begin{bmatrix} 4 & 1 \\\\ 2 & 3 \\end{bmatrix}$ are:",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "$1$ and $6$", optionImage: "" },
      { optionId: "b", optionText: "$2$ and $5$", optionImage: "" },
      { optionId: "c", optionText: "$3$ and $4$", optionImage: "" },
      { optionId: "d", optionText: "$-2$ and $5$", optionImage: "" },
    ],
    correctAnswers: ["b"],
    marks: 2,
    negativeMarks: 0.67,
    difficulty: "medium",
    solution:
      "Trace $\\operatorname{tr}(A) = 4 + 3 = 7$ and determinant $\\det(A) = (4)(3) - (1)(2) = 10$. The characteristic equation is $\\lambda^2 - 7\\lambda + 10 = 0 \\Rightarrow (\\lambda - 2)(\\lambda - 5) = 0$, giving eigenvalues $2$ and $5$. Correct option: **(b)**.",
  },
  {
    questionId: "ECE-P1-T2-EC05",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "MCQ_MULTIPLE",
    questionText:
      "[MSQ — Select ALL correct statements] Which of the following statements are TRUE about negative feedback in an electronic amplifier?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "It increases the closed-loop bandwidth.", optionImage: "" },
      { optionId: "b", optionText: "It reduces sensitivity of gain to parameter variations.", optionImage: "" },
      { optionId: "c", optionText: "It increases the mid-band voltage gain.", optionImage: "" },
      { optionId: "d", optionText: "It reduces non-linear distortion.", optionImage: "" },
    ],
    correctAnswers: ["a", "b", "d"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "Negative feedback trades off mid-band gain (reducing it by $1 + A\\beta$, so (c) is False) in exchange for wider bandwidth (a), improved gain stability/reduced sensitivity (b), and lower harmonic/non-linear distortion (d). Correct options: **(a, b, d)**.",
  },
  {
    questionId: "ECE-P1-T2-EC06",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "MCQ_MULTIPLE",
    questionText:
      "[MSQ — Select ALL correct options] Which of the following modulation schemes are classified as constant-envelope angle modulation?",
    diagramLink: null,
    options: [
      { optionId: "a", optionText: "Frequency Modulation (FM)", optionImage: "" },
      { optionId: "b", optionText: "Phase Modulation (PM)", optionImage: "" },
      { optionId: "c", optionText: "Double-Sideband Suppressed Carrier (DSB-SC)", optionImage: "" },
      { optionId: "d", optionText: "Quadrature Amplitude Modulation (QAM)", optionImage: "" },
    ],
    correctAnswers: ["a", "b"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "Both FM and PM keep the carrier amplitude constant while varying the instantaneous phase/frequency (angle modulation). DSB-SC and QAM vary the carrier envelope amplitude. Correct options: **(a, b)**.",
  },
  {
    questionId: "ECE-P1-T2-EC07",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "NUMERICAL",
    questionText:
      "A series RLC circuit has $R = 10\\,\\Omega$, $L = 1\\,\\text{mH}$, and $C = 10\\,\\mu\\text{F}$. Find the resonant angular frequency $\\omega_0$ in $\\text{rad/s}$ (exact integer).",
    diagramLink: null,
    options: [],
    correctAnswers: ["9990-10010"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "The series resonant angular frequency is $\\omega_0 = \\dfrac{1}{\\sqrt{LC}} = \\dfrac{1}{\\sqrt{10^{-3} \\times 10^{-5}}} = \\dfrac{1}{\\sqrt{10^{-8}}} = 10^4 = 10000\\,\\text{rad/s}$.",
  },
  {
    questionId: "ECE-P1-T2-EC08",
    domainId: "ECE",
    packId: "Pack 1",
    testId: "Test 2",
    section: "subject",
    type: "NUMERICAL",
    questionText:
      "An ideal $8$-bit Digital-to-Analog Converter (DAC) has a full-scale reference voltage $V_{\\text{ref}} = 5.12\\,\\text{V}$. What is its step size (LSB resolution) in $\\text{mV}$?",
    diagramLink: null,
    options: [],
    correctAnswers: ["19.9-20.1"],
    marks: 2,
    negativeMarks: 0,
    difficulty: "medium",
    solution:
      "Step size (1 LSB) = $\\dfrac{V_{\\text{ref}}}{2^N} = \\dfrac{5.12\\,\\text{V}}{2^8} = \\dfrac{5.12}{256} = 0.02\\,\\text{V} = 20\\,\\text{mV}$.",
  },
];

export const ALL_DEMO_QUESTIONS = [...DEMO_ECE_QUESTIONS, ...DEMO_ECE_TEST2_QUESTIONS];

export const DEMO_SOLUTIONS_BY_ID = Object.fromEntries(
  ALL_DEMO_QUESTIONS.map((q) => [q.questionId, q.solution || ""])
);
