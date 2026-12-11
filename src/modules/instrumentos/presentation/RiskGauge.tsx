import { Box, Typography } from "@mui/material";
import { getGaugeValue } from "./result-visuals";
import useAnimatedGauge from "./useAnimatedGauge";

const GREEN = "#015D67";
const TRACK = "#D9D9D9";
const TEXT_DARK = "#0F3C3E";

const WIDTH = 320;
const HEIGHT = 185;
const RADIUS = 150;
const CENTER_X = WIDTH / 2;
const CENTER_Y = 160;
const STROKE_WIDTH = 18;

// M <left point> A <radius,radius> <rotation> <large-arc> <sweep> <right point>
// draws the top half of the circle (left -> over the top -> right).
const ARC_PATH = `M ${CENTER_X - RADIUS} ${CENTER_Y} A ${RADIUS} ${RADIUS} 0 0 1 ${CENTER_X + RADIUS} ${CENTER_Y}`;

type RiskGaugeProps = {
  percentage: number;
  color: string;
  caption?: string;
  animationKey?: string;
  duration?: number;
  reducedMotion?: boolean;
  onAnimationComplete?: (key: string) => void;
};

export default function RiskGauge({
  percentage,
  color,
  caption,
  animationKey,
  duration,
  reducedMotion,
  onAnimationComplete,
}: RiskGaugeProps) {
  const target = getGaugeValue(percentage);
  const { percentage: animatedPercentage, isAnimating } = useAnimatedGauge(percentage, {
    animationKey,
    duration,
    reducedMotion,
    onAnimationComplete,
  });
  const { percentage: clamped, angle } = getGaugeValue(animatedPercentage);
  const finalPercentage = target.percentage;

  return (
    <Box
      data-testid="risk-gauge"
      data-animation-state={isAnimating ? "running" : "complete"}
      data-final-percentage={finalPercentage}
      sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, width: "100%" }}
    >
      <Box sx={{ position: "relative", width: "100%", maxWidth: WIDTH, aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
        <svg
          role="img"
          aria-label={caption ? `${finalPercentage}% da pontuação` : `${finalPercentage}% de risco`}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          width="100%"
          height="100%"
        >
          <path d={ARC_PATH} fill="none" stroke={TRACK} strokeWidth={STROKE_WIDTH} />
          {clamped > 0 && <path
            data-testid="gauge-fill"
            data-angle={angle}
            d={ARC_PATH}
            fill="none"
            stroke={color}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="butt"
            pathLength={100}
            strokeDasharray={`${clamped} 100`}
          />}
          <text x="10" y="180" fill="#667085" fontSize="12" textAnchor="middle">0</text>
          <text x="310" y="180" fill="#667085" fontSize="12" textAnchor="end">100</text>
        </svg>
        <Box
          sx={{
            position: "absolute",
            top: "66%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            textAlign: "center",
          }}
        >
          <Typography
            data-testid="gauge-value"
            aria-hidden="true"
            component="p"
            sx={{ color: GREEN, fontSize: { xs: 30, sm: 32 }, fontWeight: 700, lineHeight: 1 }}
          >
            {clamped}%
          </Typography>
        </Box>
      </Box>
      <Typography component="p" sx={{ color: TEXT_DARK, fontSize: { xs: 14, sm: 16 }, textAlign: "center" }}>
        {caption ?? "Porcentagem de Risco"}
      </Typography>
    </Box>
  );
}
