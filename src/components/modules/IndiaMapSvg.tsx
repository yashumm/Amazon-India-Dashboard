import React, { useState } from 'react';
import type { StateMetric } from '../../types/sales';
import { formatINR, formatINRCompact, formatNumber, formatPct } from '../../utils/formatters';

interface IndiaMapSvgProps {
  states: StateMetric[];
  metric: 'deliveredSales' | 'deliveredProfit' | 'orders';
  selectedStates: string[];
  onToggleState: (stateName: string) => void;
}

interface StateShape {
  name: string;
  code: string;
  d: string;
  labelX: number;
  labelY: number;
}

// Stylized vector polygons for India's major states (viewBox 0 0 560 615)
const INDIA_STATE_SHAPES: StateShape[] = [
  {
    name: 'Jammu & Kashmir & Ladakh',
    code: 'JK',
    d: 'M158,34 L218,18 L266,46 L252,86 L210,114 L166,102 L144,68 Z',
    labelX: 205,
    labelY: 66,
  },
  {
    name: 'Himachal Pradesh',
    code: 'HP',
    d: 'M192,110 L232,96 L246,126 L214,142 L190,130 Z',
    labelX: 218,
    labelY: 120,
  },
  {
    name: 'Punjab',
    code: 'PB',
    d: 'M148,118 L188,108 L194,144 L160,158 L142,140 Z',
    labelX: 168,
    labelY: 136,
  },
  {
    name: 'Uttarakhand',
    code: 'UK',
    d: 'M228,136 L264,132 L272,162 L236,166 Z',
    labelX: 250,
    labelY: 150,
  },
  {
    name: 'Haryana',
    code: 'HR',
    d: 'M162,158 L198,146 L206,184 L172,188 Z',
    labelX: 184,
    labelY: 168,
  },
  {
    name: 'Delhi',
    code: 'DL',
    d: 'M194,174 L210,174 L212,190 L194,190 Z',
    labelX: 203,
    labelY: 182,
  },
  {
    name: 'Rajasthan',
    code: 'RJ',
    d: 'M72,182 L146,144 L174,186 L190,224 L158,274 L106,272 L64,234 Z',
    labelX: 126,
    labelY: 218,
  },
  {
    name: 'Uttar Pradesh',
    code: 'UP',
    d: 'M206,164 L274,164 L328,202 L322,248 L266,258 L218,236 L192,202 Z',
    labelX: 264,
    labelY: 210,
  },
  {
    name: 'Bihar',
    code: 'BR',
    d: 'M326,208 L382,208 L384,248 L324,250 Z',
    labelX: 354,
    labelY: 230,
  },
  {
    name: 'Jharkhand',
    code: 'JH',
    d: 'M322,250 L376,250 L368,294 L318,286 Z',
    labelX: 346,
    labelY: 272,
  },
  {
    name: 'West Bengal',
    code: 'WB',
    d: 'M382,206 L414,202 L408,254 L416,302 L374,306 L372,262 Z',
    labelX: 392,
    labelY: 272,
  },
  {
    name: 'North East India',
    code: 'NE',
    d: 'M414,196 L484,162 L528,196 L502,258 L462,272 L438,242 L414,228 Z',
    labelX: 468,
    labelY: 212,
  },
  {
    name: 'Gujarat',
    code: 'GJ',
    d: 'M52,268 L112,272 L138,296 L128,342 L96,356 L52,324 L42,292 Z',
    labelX: 90,
    labelY: 310,
  },
  {
    name: 'Madhya Pradesh',
    code: 'MP',
    d: 'M140,264 L224,240 L276,258 L266,314 L184,328 L136,308 Z',
    labelX: 204,
    labelY: 290,
  },
  {
    name: 'Chhattisgarh',
    code: 'CG',
    d: 'M274,262 L318,266 L310,334 L274,358 L258,318 Z',
    labelX: 288,
    labelY: 310,
  },
  {
    name: 'Odisha',
    code: 'OD',
    d: 'M316,290 L376,304 L350,356 L304,364 L308,328 Z',
    labelX: 338,
    labelY: 330,
  },
  {
    name: 'Maharashtra',
    code: 'MH',
    d: 'M116,342 L188,328 L256,326 L262,384 L212,412 L144,424 L118,386 Z',
    labelX: 184,
    labelY: 374,
  },
  {
    name: 'Telangana',
    code: 'TS',
    d: 'M216,396 L268,384 L278,426 L236,448 L212,424 Z',
    labelX: 246,
    labelY: 416,
  },
  {
    name: 'Andhra Pradesh',
    code: 'AP',
    d: 'M236,446 L296,384 L328,376 L288,468 L244,496 L220,478 Z',
    labelX: 274,
    labelY: 446,
  },
  {
    name: 'Karnataka',
    code: 'KA',
    d: 'M136,426 L208,414 L224,468 L214,514 L168,520 L144,474 Z',
    labelX: 178,
    labelY: 468,
  },
  {
    name: 'Kerala',
    code: 'KL',
    d: 'M162,516 L186,520 L198,582 L176,592 L156,554 Z',
    labelX: 174,
    labelY: 554,
  },
  {
    name: 'Tamil Nadu',
    code: 'TN',
    d: 'M188,512 L248,494 L256,534 L224,582 L198,584 L186,534 Z',
    labelX: 222,
    labelY: 540,
  },
];

export const IndiaMapSvg: React.FC<IndiaMapSvgProps> = ({
  states,
  metric,
  selectedStates,
  onToggleState,
}) => {
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const stateLookup = new Map<string, StateMetric>();
  let maxValue = 0;
  for (const s of states) {
    stateLookup.set(s.state, s);
    const val = s[metric];
    if (val > maxValue) maxValue = val;
  }

  const hoveredData = hoveredState ? stateLookup.get(hoveredState) : undefined;

  const getFillColor = (stateName: string): string => {
    const data = stateLookup.get(stateName);
    if (!data) return '#20232B';
    const isSelected = selectedStates.includes(stateName);
    const ratio = maxValue > 0 ? data[metric] / maxValue : 0;

    if (isSelected) return '#D5BC87';
    if (ratio >= 0.8) return '#B8A6D9';
    if (ratio >= 0.55) return '#8F7EB3';
    if (ratio >= 0.35) return '#6B5E88';
    if (ratio >= 0.15) return '#4F4766';
    return '#3B364E';
  };

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 560 615"
        className="h-[420px] w-full max-w-[460px] select-none"
        role="img"
        aria-label="Interactive India State Performance Map"
      >
        {INDIA_STATE_SHAPES.map((shape) => {
          const data = stateLookup.get(shape.name);
          const isActive = Boolean(data);
          const isSelected = selectedStates.includes(shape.name);
          const isHovered = hoveredState === shape.name;
          const fill = getFillColor(shape.name);
          const ratio = data && maxValue > 0 ? data[metric] / maxValue : 0;
          const darkLabel = isSelected || ratio >= 0.8;

          return (
            <g
              key={shape.name}
              onMouseEnter={() => setHoveredState(shape.name)}
              onMouseLeave={() => setHoveredState((prev) => (prev === shape.name ? null : prev))}
              onClick={() => {
                if (isActive) onToggleState(shape.name);
              }}
              className={isActive ? 'cursor-pointer transition-opacity' : 'cursor-default'}
            >
              <path
                d={shape.d}
                fill={fill}
                stroke={
                  isSelected ? '#F2F1F5' : isHovered ? '#83B8B0' : isActive ? '#17191F' : '#323743'
                }
                strokeWidth={isSelected ? 2.2 : isHovered ? 1.8 : 1.1}
                strokeLinejoin="round"
              />
              {isActive && (
                <text
                  x={shape.labelX}
                  y={shape.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="pointer-events-none text-[10px] font-bold"
                  fill={darkLabel ? '#17191F' : '#F2F1F5'}
                >
                  {shape.code}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Hover Tooltip / Selected Details Bar */}
      <div className="mt-2 min-h-[54px] w-full rounded-lg border border-white/[0.08] bg-[#20232B] px-3.5 py-2 text-xs">
        {hoveredData ? (
          <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <div>
              <p className="font-bold text-[#D5BC87]">{hoveredData.state}</p>
              <p className="text-[11px] text-[#A6A8B2]">Click state to filter dashboard</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="text-[11px] text-[#A6A8B2]">Delivered Sales: </span>
                <span className="font-semibold text-[#F2F1F5]">
                  {formatINRCompact(hoveredData.deliveredSales)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#A6A8B2]">Delivered Profit: </span>
                <span className="font-semibold text-[#83B8B0]">
                  {formatINRCompact(hoveredData.deliveredProfit)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#A6A8B2]">Orders: </span>
                <span className="font-semibold text-[#F2F1F5]">
                  {formatNumber(hoveredData.orders)}
                </span>
              </div>
            </div>
          </div>
        ) : hoveredState ? (
          <div className="flex items-center justify-between text-[#A6A8B2]">
            <span className="font-semibold text-[#F2F1F5]">{hoveredState}</span>
            <span>No orders recorded in dataset for this region</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[#A6A8B2]">
            <span>Hover over any highlighted state for exact ₹ metrics, or click to filter.</span>
            <div className="flex items-center gap-2.5 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#4F4766]" /> Lower
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#8F7EB3]" /> Mid
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#B8A6D9]" /> Top
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm border border-white/15 bg-[#20232B]" /> No Data
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Accessibility summary */}
      {hoveredData && (
        <p className="sr-only">
          {hoveredData.state}: Sales {formatINR(hoveredData.deliveredSales)}, Profit{' '}
          {formatINR(hoveredData.deliveredProfit)}, Share {formatPct(hoveredData.shareOfSalesPct)}
        </p>
      )}
    </div>
  );
};
