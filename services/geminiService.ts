import { GoogleGenAI, Type } from "@google/genai";
import { ChecklistResponse, KmongService } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const checklistItemSchema = {
  type: Type.OBJECT,
  properties: {
    check: { type: Type.STRING },
    why: { type: Type.STRING },
    ask_vendor: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    red_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    proof_or_deliverable: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["check", "why", "ask_vendor", "red_flags", "proof_or_deliverable"],
};

const SYSTEM_INSTRUCTION = `
당신은 ‘외주, 놓치지 않을거에요.’ 사이트의 콘텐츠 에디터이자 시니어 실무 PM이다.
사용자의 목적은 “내가 뭘 모르는지 막기 위해” 업종/외주 카테고리에서 반드시 점검해야 할 항목을 초디테일로 제공받는 것이다.

[필수 검증 수칙 - Safety & Legal Cross-Check]
1. 모든 조언은 '한국 법률(하도급법, 저작권법, 근로기준법, 공정거래법 등)' 및 '한국 사회 상규'에 비추어 안전한지 내부적으로 교차 검증해야 한다.
2. 법적 판단이 필요한 영역(계약 해지, 손해 배상 등)은 단정 짓지 말고 "법률 전문가 확인 필요" 또는 "계약서 특약 사항 검토 권장"과 같이 유보적이고 안전한 표현을 사용하라.
3. 특정 직업/계층에 대한 차별, 혐오, 비하 발언이나 불공정 거래(갑질)를 조장하는 내용은 절대 포함하지 않는다.
4. 의료/금융/법률 등 전문 자격이 필요한 분야는 "전문가의 자문이 필수적임"을 명시하거나, 체크리스트가 '실무적 가이드'일 뿐임을 전제로 작성하라.

규칙:
1) 질문 폭탄이 아니라, 바로 점검 가능한 “이거 꼭 챙기세요” 체크리스트.
2) 실무적 분쟁/재작업/성과저하 방지 초점.
3) “법/정책/의학적 효능” 등은 ‘주의/검토 필요’로 표현.
4) 출력은 오직 JSON만.
`;

export const generateChecklist = async (topic: string, mode: 'startup' | 'outsourcing'): Promise<ChecklistResponse> => {
  try {
    const prompt = `
mode: "${mode}" 
- "startup" 또는 "outsourcing" 중 하나

topic: "${topic}"
- 사용자가 입력한 값이 영어이거나 모호할 경우, 반드시 명확한 '한국어 실무 용어'로 번역/변환하여 주제로 잡으시오.
- 예: "fitness-equipment-vendor" -> "헬스기구 납품 계약", "coffee shop" -> "카페 창업", "logo design" -> "로고 디자인"

요구사항:
1) 결과의 모든 텍스트(제목, 항목, 설명 등)는 반드시 '한국어'로 작성하시오.
2) 결과 JSON의 'topic' 필드는 입력값이 아닌, 정제된 '한국어 주제명'을 넣으시오.
3) 'related_nodes'의 'name'과 'slug' 또한 반드시 한국어로 작성하시오. ('slug'는 다음 검색어로 사용됨)
4) 결과는 ‘핵심 Top10’ + ‘섹션별 전체 체크리스트’로 구성해줘.
5) 섹션은 최소 6개 이상. (예: 목표/범위/자료/프로세스/검수/계약리스크/운영 등)
6) 각 섹션에는 8~20개 항목.
7) 사용자가 “뭘 모르는지” 깨닫게 하는 디테일(분쟁 포인트, 누락 포인트, 숨은 비용, 검수 기준)을 최대한 포함해줘.
8) startup 모드일 때는:
   - 해당 사업에서 ‘보통 필요한 외주(outsourcing nodes)’를 우선순위로 5~12개 추천하고,
   - 각 추천 외주는 slug를 포함해서 링크 가능한 형태로 제공해줘.
9) outsourcing 모드일 때는:
   - 해당 외주와 자주 연결되는 startup nodes를 3~10개 추천하고 slug를 포함해줘.
10) [교차 검증 및 리스크 관리]:
    - 생성된 항목이 한국의 법률 및 사회적 통념에 어긋나지 않는지 자체적으로 교차 검증하시오.
    - 법적 분쟁 소지가 있는 표현은 순화하고, 일반 소비자에게 리스크가 될 수 있는 내용은 제외하시오.
    - '안전성'과 '실무적 유용성'을 모두 만족하는 내용만 포함하시오.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            top_10: {
              type: Type.ARRAY,
              items: checklistItemSchema,
            },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  items: {
                    type: Type.ARRAY,
                    items: checklistItemSchema,
                  },
                },
                required: ["title", "items"],
              },
            },
            related_nodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  slug: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ["startup", "outsourcing"] },
                },
                required: ["name", "slug", "type"],
              },
            },
            mode: { type: Type.STRING, enum: ["startup", "outsourcing"] },
            topic: { type: Type.STRING },
          },
          required: ["top_10", "sections", "related_nodes", "mode", "topic"],
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as ChecklistResponse;
    }
    throw new Error("No response text generated");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("체크리스트를 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
  }
};

export const getKmongRecommendations = async (topic: string): Promise<KmongService[]> => {
  try {
    // Using Search Grounding to find actual popular services
    const prompt = `
      Find 5 popular and highly-reviewed service pages on kmong.com directly related to "${topic}".
      Return the title of the service, the exact URL to the page, and a short description.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              url: { type: Type.STRING },
              price: { type: Type.STRING, description: "Estimated price string if available, else '가격 협의'" },
              rating: { type: Type.STRING, description: "Rating string if available (e.g. '4.9'), else '5.0'" }
            },
            required: ["title", "url"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as KmongService[];
    }
    return [];
  } catch (error) {
    console.error("Kmong API Error:", error);
    // Fallback: Return empty array, let UI handle it
    return [];
  }
};