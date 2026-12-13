import {answerQuestion} from "../src/index";

const answer = answerQuestion("What happens when I mix vinegar and baking soda?");

console.log(answer.result.headline);
console.log(answer.result.summary);
console.log(`Equation: ${answer.result.equation}`);
console.log(`pH: ${answer.result.values.pH}`);
for (const observation of answer.result.observations) {
  console.log(`- [${observation.kind}] ${observation.label}: ${observation.detail}`);
}
