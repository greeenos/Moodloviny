type GPTAnswer = {
  question: string;
  response: string;
  normalizedResponse: string;
  confidence?: number;
  explanation?: string;
};

export default GPTAnswer;
