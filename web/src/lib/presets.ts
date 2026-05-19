export interface DomainPreset {
  name: string;
  nameZh: string;
  keywords: string[];
  arxiv_categories: string[];
}

export const DOMAIN_PRESETS: DomainPreset[] = [
  {
    name: "Computer Vision",
    nameZh: "计算机视觉",
    keywords: ["computer vision", "image recognition", "object detection", "segmentation", "visual understanding"],
    arxiv_categories: ["cs.CV"],
  },
  {
    name: "NLP & Language Models",
    nameZh: "NLP与语言模型",
    keywords: ["natural language processing", "language model", "text generation", "translation", "sentiment analysis"],
    arxiv_categories: ["cs.CL"],
  },
  {
    name: "Robotics",
    nameZh: "机器人学",
    keywords: ["robotics", "manipulation", "grasping", "locomotion", "robot learning"],
    arxiv_categories: ["cs.RO"],
  },
  {
    name: "Reinforcement Learning",
    nameZh: "强化学习",
    keywords: ["reinforcement learning", "policy optimization", "reward shaping", "exploration", "multi-agent"],
    arxiv_categories: ["cs.LG", "cs.AI"],
  },
  {
    name: "Multimodal Learning",
    nameZh: "多模态学习",
    keywords: ["multimodal", "vision-language", "image-text", "cross-modal", "visual question answering"],
    arxiv_categories: ["cs.CV", "cs.CL"],
  },
  {
    name: "Diffusion Models",
    nameZh: "扩散模型",
    keywords: ["diffusion model", "generative model", "image generation", "score matching", "denoising"],
    arxiv_categories: ["cs.CV", "cs.LG"],
  },
  {
    name: "Large Language Models",
    nameZh: "大语言模型",
    keywords: ["large language model", "LLM", "instruction tuning", "alignment", "reasoning"],
    arxiv_categories: ["cs.CL", "cs.AI"],
  },
  {
    name: "Graph Neural Networks",
    nameZh: "图神经网络",
    keywords: ["graph neural network", "graph learning", "node classification", "link prediction", "knowledge graph"],
    arxiv_categories: ["cs.LG"],
  },
  {
    name: "AI Agents",
    nameZh: "AI智能体",
    keywords: ["AI agent", "autonomous agent", "tool use", "planning", "reasoning agent"],
    arxiv_categories: ["cs.AI", "cs.CL"],
  },
  {
    name: "Medical AI",
    nameZh: "医学AI",
    keywords: ["medical imaging", "clinical NLP", "drug discovery", "health AI", "pathology"],
    arxiv_categories: ["cs.CV", "cs.AI"],
  },
  {
    name: "Autonomous Driving",
    nameZh: "自动驾驶",
    keywords: ["autonomous driving", "self-driving", "3D perception", "LiDAR", "trajectory planning"],
    arxiv_categories: ["cs.CV", "cs.RO"],
  },
  {
    name: "Embodied AI",
    nameZh: "具身智能",
    keywords: ["embodied AI", "simulation", "navigation", "interactive perception", "VLA"],
    arxiv_categories: ["cs.RO", "cs.CV", "cs.AI"],
  },
];
