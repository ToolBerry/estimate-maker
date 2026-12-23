import { $t } from '../lib/i18n'
import type { ToolSampleDocument } from './tools.types'

const generic: ToolSampleDocument = {
  businessName: $t`Northgate Home Services`,
  clientName: $t`Teresa Coleman`,
  clientAddress: '1207 Hollis Ave, Columbus, OH 43215',
  lines: [
    {
      description: $t`Remove damaged deck boards and inspect framing`,
      quantity: 1,
      unitPrice: 42000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Install new composite decking (sq ft)`,
      quantity: 180,
      unitPrice: 600,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Composite deck boards, hidden fasteners and trim`,
      quantity: 1,
      unitPrice: 238000,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Replace stair treads and rail cap`,
      quantity: 1,
      unitPrice: 36500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Stair treads, rail cap and hardware`,
      quantity: 1,
      unitPrice: 29500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Debris removal and dump fee`,
      quantity: 1,
      unitPrice: 17500,
      lineKind: 'other',
      taxable: false,
    },
  ],
  taxRate: 8,
  notes: $t`This estimate is valid for 30 days. A 30% deposit is due on acceptance to order materials. Not included: joist or beam replacement if the framing is rotted. Any extra work is priced and approved in writing before we start it.`,
}

const landscaping: ToolSampleDocument = {
  businessName: $t`Stone Creek Landscapes`,
  clientName: $t`Marcus Bell`,
  clientAddress: '910 Linden Ave, Raleigh, NC 27605',
  lines: [
    {
      description: $t`Spring cleanup: leaves and debris, cut back perennials, edge all beds`,
      quantity: 1,
      unitPrice: 42500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Double-shredded hardwood mulch, per cubic yard`,
      quantity: 6,
      unitPrice: 4500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Mulch delivery`,
      quantity: 1,
      unitPrice: 7500,
      lineKind: 'other',
      taxable: false,
    },
    {
      description: $t`Mulch install, per cubic yard`,
      quantity: 6,
      unitPrice: 6000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Tall fescue sod, installed, per sq ft (side yard, about 400 sq ft)`,
      quantity: 400,
      unitPrice: 165,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Boxwood shrubs, 3 gallon, planted, 1-year plant warranty`,
      quantity: 5,
      unitPrice: 6500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Irrigation spring start-up and zone check, 6 zones`,
      quantity: 1,
      unitPrice: 12500,
      lineKind: 'labor',
      taxable: false,
    },
  ],
  taxRate: 7.25,
  notes: $t`Valid for 30 days. 50% deposit to schedule, balance on completion. Quantities are based on our site measurements; extra material is billed at the unit prices above. Plant warranty requires regular watering. Not included: stump grinding, grading and irrigation repairs.`,
}

const cleaning: ToolSampleDocument = {
  businessName: $t`Clearwater Maid Service`,
  clientName: $t`Priya Raman`,
  clientAddress: '58 Juniper Ct, Columbus, OH 43215',
  lines: [
    {
      description: $t`First clean (deep), 4 bed 2.5 bath, about 2,400 sq ft, 2 cleaners`,
      quantity: 1,
      unitPrice: 34000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Recurring biweekly clean, per visit, starting with visit 2`,
      quantity: 1,
      unitPrice: 17500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Add-on: inside oven`,
      quantity: 1,
      unitPrice: 4000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Add-on: inside refrigerator`,
      quantity: 1,
      unitPrice: 4000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Add-on: inside kitchen cabinets, emptied by client`,
      quantity: 1,
      unitPrice: 6000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Add-on: interior windows and sills, first floor`,
      quantity: 1,
      unitPrice: 5500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Pet hair surcharge, 2 dogs`,
      quantity: 1,
      unitPrice: 2500,
      lineKind: 'other',
      taxable: false,
    },
  ],
  taxRate: null,
  notes: $t`Valid for 30 days. Price assumes the home matches the walk-through on the estimate date. We bring all supplies and equipment. Not included: walls, exterior windows, laundry and biohazard cleanup. Recurring rate applies with visits at least every 2 weeks. The total shows the first clean with its add-ons and surcharge, plus one recurring visit.`,
}

const handyman: ToolSampleDocument = {
  businessName: $t`Keystone Fix-It Services`,
  clientName: $t`Laura Mendes`,
  clientAddress: '1736 Birchwood Dr, Aurora, CO 80012',
  lines: [
    {
      description: $t`Replace kitchen faucet, client-supplied fixture`,
      quantity: 1,
      unitPrice: 18500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Patch and texture drywall, 2 holes under 6 in, primed`,
      quantity: 2,
      unitPrice: 9500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Rehang and adjust 3 interior doors that stick`,
      quantity: 3,
      unitPrice: 6500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Mount 65 in TV on drywall, cables in surface raceway`,
      quantity: 1,
      unitPrice: 15000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Recaulk tub and shower surround`,
      quantity: 1,
      unitPrice: 14000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Materials allowance: supply lines, joint compound, caulk, anchors, hardware`,
      quantity: 1,
      unitPrice: 8500,
      lineKind: 'materials',
      taxable: true,
    },
  ],
  taxRate: 8,
  notes: $t`Valid for 30 days. Materials allowance is billed at actual cost; we will ask before going over. 2-hour minimum per visit. Price assumes no damage behind walls or under the sink; hidden damage is quoted before work continues. No electrical or gas work.`,
}

const pressureWashing: ToolSampleDocument = {
  businessName: $t`Bright Surface Power Washing`,
  clientName: $t`Marcus Delgado`,
  clientAddress: '418 Cedar Hollow Dr, Charlotte, NC 28277',
  lines: [
    {
      description: $t`Driveway surface cleaning, 800 sq ft`,
      quantity: 800,
      unitPrice: 25,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`House wash, vinyl siding, two-story (soft wash)`,
      quantity: 1,
      unitPrice: 42500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Deck cleaning and brightening, 300 sq ft`,
      quantity: 300,
      unitPrice: 75,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Penetrating deck sealant, 5 gal`,
      quantity: 1,
      unitPrice: 18500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Siding cleaning solution and surfactant`,
      quantity: 1,
      unitPrice: 3500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Bundle discount, three services in one visit`,
      quantity: 1,
      unitPrice: 5000,
      lineKind: 'discount',
      taxable: false,
    },
  ],
  taxRate: 7.25,
  notes: $t`Payment due on completion. A 1.5% monthly late fee applies after 30 days. Thanks for your business.`,
}

const poolService: ToolSampleDocument = {
  businessName: $t`Clearwater Pool Care`,
  clientName: $t`Linda Okafor`,
  clientAddress: '7731 Desert Willow Way, Scottsdale, AZ 85255',
  lines: [
    {
      description: $t`Weekly pool service, September (4 visits)`,
      quantity: 1,
      unitPrice: 18000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Chlorine tablets, 3 in., 25 lb bucket`,
      quantity: 1,
      unitPrice: 12900,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Muriatic acid, 1 gal`,
      quantity: 2,
      unitPrice: 1400,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Cartridge filter deep clean`,
      quantity: 1,
      unitPrice: 9500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Salt cell inspection and descaling`,
      quantity: 1,
      unitPrice: 6500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Pump lid O-ring, replaced`,
      quantity: 1,
      unitPrice: 2400,
      lineKind: 'materials',
      taxable: true,
    },
  ],
  taxRate: 8.05,
  notes: $t`Monthly service is billed on the 1st and due by the 15th. Chemicals and parts are billed at the end of the month. Thank you.`,
}

const plumbing: ToolSampleDocument = {
  businessName: $t`Clearwater Plumbing Co.`,
  clientName: $t`Ruth Delgado`,
  clientAddress: '3415 Pine Hollow Dr, Raleigh, NC 27612',
  lines: [
    {
      description: $t`Remove existing 40 gal gas water heater, install new 50 gal unit`,
      quantity: 1,
      unitPrice: 85000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`50 gal atmospheric vent gas water heater, 6-year tank warranty`,
      quantity: 1,
      unitPrice: 98000,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Thermal expansion tank, gas flex connector, sediment trap, T&P discharge line`,
      quantity: 1,
      unitPrice: 21500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Replace corroded water shutoff valve above heater`,
      quantity: 1,
      unitPrice: 14500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Haul-away and disposal of old tank`,
      quantity: 1,
      unitPrice: 7500,
      lineKind: 'other',
      taxable: false,
    },
    {
      description: $t`Plumbing permit and inspection`,
      quantity: 1,
      unitPrice: 12500,
      lineKind: 'other',
      taxable: false,
    },
    {
      description: $t`Option: sewer camera inspection, main line to the street`,
      quantity: 1,
      unitPrice: 29500,
      lineKind: 'labor',
      taxable: false,
    },
  ],
  taxRate: 7.25,
  notes: $t`Valid for 30 days. 25% deposit due on acceptance, balance on completion. Not included: venting or gas line changes if the new unit does not meet code with the existing vent, drywall repair. The sewer camera line is optional; remove it if not wanted.`,
}

const hvac: ToolSampleDocument = {
  businessName: $t`Northpoint Heating & Air`,
  clientName: $t`Kevin Okafor`,
  clientAddress: '880 Willow Bend Ct, Charlotte, NC 28277',
  lines: [
    {
      description: $t`Good: 3-ton 14.3 SEER2 heat pump and matched air handler`,
      quantity: 1,
      unitPrice: 685000,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Installation labor, 2-person crew, startup and commissioning`,
      quantity: 1,
      unitPrice: 240000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`New line set, condenser pad, disconnect and whip`,
      quantity: 1,
      unitPrice: 62000,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Programmable thermostat, installed`,
      quantity: 1,
      unitPrice: 18500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Removal and refrigerant recovery of old system`,
      quantity: 1,
      unitPrice: 35000,
      lineKind: 'other',
      taxable: false,
    },
    {
      description: $t`Mechanical permit and inspection`,
      quantity: 1,
      unitPrice: 17500,
      lineKind: 'other',
      taxable: false,
    },
  ],
  taxRate: 7.25,
  notes: $t`Valid for 30 days. Better option: 3-ton 16 SEER2 two-stage heat pump with a variable-speed air handler, add $2,400. Optional 1-year maintenance plan with 2 tune-ups, $199. 30% deposit to order equipment. Not included: ductwork changes, electrical panel work, drywall. Ask us about current state and utility rebate programs.`,
}

const electrical: ToolSampleDocument = {
  businessName: $t`Brightline Electric LLC`,
  clientName: $t`Priya Shah`,
  clientAddress: '5120 Cedar Crest Ln, Denver, CO 80222',
  lines: [
    {
      description: $t`Upgrade service from 100A to 200A, replace main panel`,
      quantity: 1,
      unitPrice: 260000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`200A main breaker panel, breakers and meter base`,
      quantity: 1,
      unitPrice: 115000,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Replace service mast and service entrance conductors`,
      quantity: 1,
      unitPrice: 68000,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Grounding electrode system and bonding to current code`,
      quantity: 1,
      unitPrice: 32000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`EV charger circuit to garage, installed and tested`,
      quantity: 1,
      unitPrice: 45000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`50A GFCI breaker, 6 AWG copper and NEMA 14-50 receptacle`,
      quantity: 1,
      unitPrice: 27000,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Electrical permit and inspection`,
      quantity: 1,
      unitPrice: 25000,
      lineKind: 'other',
      taxable: false,
    },
    {
      description: $t`Utility disconnect and reconnect coordination`,
      quantity: 1,
      unitPrice: 15000,
      lineKind: 'other',
      taxable: false,
    },
  ],
  taxRate: 8.81,
  notes: $t`Valid for 30 days. 30% deposit on acceptance. Price is based on a load calculation for the listed loads. Not included: utility company fees, drywall or stucco repair, correcting existing wiring found to be unsafe. Any extra work is priced and approved before we do it.`,
}

const pestControl: ToolSampleDocument = {
  businessName: $t`Greenline Pest Control`,
  clientName: $t`Angela Brooks`,
  clientAddress: '2714 Juniper Ridge Rd, Mesa, AZ 85203',
  lines: [
    {
      description: $t`Quarterly pest service, interior and exterior`,
      quantity: 1,
      unitPrice: 13500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Wasp nest removal at the eaves`,
      quantity: 1,
      unitPrice: 8500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Rodent bait stations, tamper-resistant`,
      quantity: 4,
      unitPrice: 2500,
      lineKind: 'materials',
      taxable: true,
    },
    {
      description: $t`Termite inspection with written report`,
      quantity: 1,
      unitPrice: 9500,
      lineKind: 'labor',
      taxable: false,
    },
  ],
  taxRate: null,
  notes: $t`Payment due on completion. If pests come back between visits, call us and we treat again at no charge.`,
}

const windowCleaning: ToolSampleDocument = {
  businessName: $t`Clear View Window Co.`,
  clientName: $t`Linda Park`,
  clientAddress: '2207 Lakeview Dr, Madison, WI 53704',
  lines: [
    {
      description: $t`Exterior window cleaning, two-story home, 24 windows`,
      quantity: 24,
      unitPrice: 1000,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Interior window cleaning, 24 windows`,
      quantity: 24,
      unitPrice: 650,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Screen cleaning and track wipe-down`,
      quantity: 1,
      unitPrice: 4500,
      lineKind: 'labor',
      taxable: false,
    },
    {
      description: $t`Hard water stain removal, 3 windows`,
      quantity: 3,
      unitPrice: 2000,
      lineKind: 'labor',
      taxable: false,
    },
  ],
  taxRate: null,
  notes: $t`Payment due on completion. We come back within 48 hours if a window is left streaked.`,
}

/** One sample document per trade. Invented businesses and customers. */
export const SAMPLES = {
  generic: generic,
  landscaping: landscaping,
  cleaning: cleaning,
  handyman: handyman,
  'pressure-washing': pressureWashing,
  'pool-service': poolService,
  plumbing: plumbing,
  hvac: hvac,
  electrical: electrical,
  'pest-control': pestControl,
  'window-cleaning': windowCleaning,
} satisfies Record<string, ToolSampleDocument>

export type SampleTrade = keyof typeof SAMPLES

const isSampleTrade = (key: string): key is SampleTrade => key in SAMPLES

/** The trades, in display order. */
export const SAMPLE_TRADES: SampleTrade[] = Object.keys(SAMPLES).filter(isSampleTrade)
