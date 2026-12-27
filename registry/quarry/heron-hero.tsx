"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";

/* Paper, water, ink, highlight and sun. */
const LOOKS = {
  marigold: ["#ffcb2e", "#2440d8", "#11131f", "#fffaf0", "#ff4a26"],
  mint: ["#bfe6cf", "#0b5d4e", "#0c1a18", "#fbfff8", "#ff6a3d"],
  blush: ["#ffc2cf", "#7a1734", "#1d0a12", "#fff8f5", "#ff5a1f"],
  ice: ["#d3e4f4", "#123a72", "#0a1424", "#ffffff", "#ff7a1a"],
};

type Link = { label: string; href: string };
type Place = { name: string; low: number; high: number; since: string };

const PLACES: Place[] = [
  { name: "Lisbon", low: 48, high: 164, since: "May" },
  { name: "Osaka", low: 389, high: 910, since: "last winter" },
  { name: "Nairobi", low: 312, high: 745, since: "March" },
  { name: "Reykjavik", low: 71, high: 238, since: "April" },
];

/* The heron in three poses: waiting, striking, and with its catch. Red is how dark, green is where the bird is, blue is the fish. */
const HERON = "data:image/webp;base64,UklGRggkAABXRUJQVlA4IPwjAACwpACdASp2Ag4BPrVYp04nJSOmJfQJeOAWiWJu/C45UcjDNbzX/ZdhFp7xX+S/bb+++9dYX8V/fP137M+3aNz2pf0/8n+cHzv/4P/O9kP6z/639t+AT9bP2P61H7teoH9pf2394L/iftb7sf7f/x/2T+AD+k/67//+2L/ufY8/cL//+4t+3H//9eb91vhc/tH/N/dL2zv//7AH/49QD/3dYP2d/3fct/zf7vlbIGv5Gzrdm/AR/JtwhAH9YPBX1TcgDhLPw3qE/yb+6ejNoiex/Yd6Ynosrp2REREREREREREREREPPAlBL8eEHnBHiWnk2YfvydGIgjfxTEfpcbnqTl0zMzME98qB+VVVVVVVVVVEwlHVpWd62ArwH/1fetDptNYFRKtNLuCCQAHqnDF6vyNNCDZiaqRFtV8y+2eQZBZyxu/fHG92RERERERERERGpwQRBYnwTKfwD1dfl+orkH/WW4yadLsOzHpVVVRsC57+34D3Xp4yp1SDJNP7Y0sqz+oLRkCblK5ZitT2ZmZmZmZmZmZjLRHFNi1+l6UbBil8JP9cyeB+VSH7pQpll3DfP8KVE4C68eSvHmjv5iIiIiIiIiIiIfi2gGMcQmJOOJRVVVVVWiJoBSe+Z+nmtkOVXHtxdJFXpnd3d3d3d3d3d3cSga/DuovFywMzSRlsGBa9VH13DKgflVQ/UhyF1oSCQjbQPaQpd+ebKv5/F+ZiXPf3X9bP6e72ZxveXZERDjtGGryNBJyFsW4jo4I0Srf11aq07u7u3dbPIZiKXCLNN79BUcdxFdJ8NYYj+uHOG6GIIam+UOeGUt5xj1duwv1w5wHG0aFG4JwCp3FqiDFLLT2J6NcYuVVVUgXpmX7Yz7r4b93TpQx0tEnN4qXaOHhzOmXa4JKmhyUrjSDqC9D8lXc1N32FHnTaNREaBd2TwbGMC6bpja0gG39FT2XfKu9uNJjsrIPpZcOgbT9bfBNeBr+s/Oqu4MmxwN3lwgBQBx4EpI3tQZlivSYNhatppALozwMa/lH379qOkcmF4hKYFI3Zoe731dkOOcyBgGYvTAypUoCskJvt5Uc9j8X5mfBAan2dhHvBGCtcljGvpE3htSdgqqyIljW4RmDCcdL6tRRC2tK+u8r5I43AyAGM77ELq/7Vh11JqAYcmfyMQzT33XsOc+ZldcOynBfd+uRHhXAD+B4TUbAwhm3eHqS3oSVMPcE7IiIdbvqEgvdBaZEz2g5q5yWffmROwmUNlMEo5cJ4kpU5PEl0gbICkRf6ZWkHS5zAnIJ0b6qOStQ2ADI4TyXibXuVwnu7u7hKql4AHlCMCqbkYI6YGy8RXf6aPfw4Hd3d2aaIknlSq7GZsDrPtE9a9HLaIHGKdn8OeC/tEfTETYfw7+rxuyxOw5LG1fm7hgdA/KPuBChQhFg7hDl8K0sqCsxwoy8RMOgflHQVjzf2heAeVUo5hfIzVV+fmQEZaTXUGovJIucbpdfN6MzDGkrCC2w2nZDtHRchKSTQurEwY8BGnQTZOXTMuxYlWDrEyFe4Hp2P5BXHS6uo3TpO9VIdE1LOZ/d3d3ZxaUK6cwtZmZmJ7uE9uY/axtoiUTNeoFiTFEX3Al2K9n09vzejLuM6ZmZmXVHdcXYL6qSuc+61LIfa4qaL32sk9wBjXREjt6NNWyJomPgE+uaAfX049RA+sVrk2DQk9D7hqstzg/Hym1BkFE0Dznn0iTfEpERD7LYyqGUzP4s1f1F4+4gKeU0jOqjm+Q3brRTVS8gA/vrAAAAtbo9xw32lcWF86AbiLaXuR+Fp5THm6i6R4WqxCy9mgleXq/N84F/dF2JWlZyH9D/Ddt6bcxArLRkoMWjJqiJy7/QL8RMIzUtlIbzhRjwYYK9U5Av0Yt5E4m6lMFUB0hPP2qBRJHvW26jhBGh3jdYjNz/bagiYFVi8N8VZxUa6iqTcHiYctPFPa/S5hPw88KuaD5stN2zDvgy7QTiufEnb8j3U9SknSUSEJyBCI27fW6Tmlx0jQ3Rwg/ebLCkVX4pHIR8Jz8fjoPRRRPBOTc1EQnlhSy5JJiv2EHDxFDniV4vQ2HbgzTOJdNBZjhbdhVTcmo5rO8MhzwEMAOjWCUx4OPlx73q9BE3Cx60fKnxbx3v7zna6icUzmf+pjpRrc/DJy/c6jeLOkkIF/Zc4pSKdS+KXVZYMkQ/sYsHOOTY/RD4exTK+1iASQ1gNEtehK1AK4/JZfPwvGR/MRfrxnlmQbtEOrlFzjTBsoTtDd4Ke9QlodaBnGax+zBdp77Ehke7lnSQFeT7+ZOd4t0mxPqjgF2+oGXPy8k/rQTz+TSAyXzwOdYyhrBRsTkuK+mEQemtK+19VVkWsKMgGPi2SDdAycTASnA1XXUFRc68uUAvsUeeWJuKMJaeTVrRLlpEBD2nSuwCyS3AbP5UOdm/qNLpQmmxAYgLCBx/Cs4DqRweScJmPfLWfL83JbfDnlMO+ThGZQJWyeWe3k5bhQ/ogeZb7VwDPQhNu/fakc+y5hOD+omUHLzGHhMM7smadQqVJqSdOFDk/sFLJahnbDO+9YBKntxAJFKsknISOD/Q09FZVlyTkpD8cbvNoDzctMr2SlhnbxLjQ1uFPJ5rAKQ/ePbE8u6ungxEw/TWIytpOZJ+ni4zJ72JKS1RwsB2Q9OZZxIlYfhqMCsc2TU5io6Qch9d+cZg+yLHae9k8/2dhoyKA8U67pEH1sJQtRZZcAPFmSVKwTkqJMasl5HODo/WbBquR3aAAqnyPhJY091bx3pZXrc1vc3jYtvBgApL+N9yZT3+Ipem7uKSlK5jiBUks+VOu84P4SroMuNeGJarrKlWUD0ulj8OSORdJNJ52tv/THqQarPIE4HeNBPnWdCT2P1V1GSdiONEFrXXhXdNDX4s5Lfwhs+j7jNy7+PYglUVdVM/7vI26KFD5ko6D5g3bnydUsibefsrAjx9cuHvTPQ2LPc7vKIGo/umv96HuWtWz3owzqlvH1JG6E3IT3IKJTwr+DZ8P+CMfcf0X9IUaOgyJb8so3EckY7cb3JcEWCcHbCk3glxe6DPyFtGC0bveeVkyvDPaLLOdPk4c2WcBwzqRwrzcjflbUvsh5083wA0u0HB/oWuise1A+0h4/dQ3rmOPB7kW48Y3V6apdIprTNYtkxcAYHSv+g6vVZ3c2xwOAmbM/rPGnGPbr+tYkr0Jj1Q2uPlT6PweSkwatQZjWgotu3wPipoI+pWH9umk9fsHPgqNQNKV6OAZSw9To9Z/3fwl4vU7Q38ojgHVtvntOwKwHY4Kp8p/sX059JT4SzoKXUGIBAjVPDo09itjwH3mDunTi1zR4W6CEcUn29uer1eszA5hvEl5YgKz5gAzas1LVsa2NZKeZ1Ru24Z87CZvQUvcRYmAGiuzM2r+t2hFPQFJMCXEITKPins7c9WMKZ3SL3t6A8FNqjufveqbaP4J5DcylhPWXn0p2GHTtOZmC/aCUfSvV7YEnGhmD/Y7xCmDCM+esl+tGCrBNtxSzfqZES/yrUt8Wz1wKgEKXbwVq7x9gLD3B6eAAEC+b5PN3v2qOPEpRSP1CF/oJtIRybqMwaI8eqEAc5XhdNPU/ky2OffyoNMWyaispQ8EmPoWM+p9ptsxj/4Jo2aqXPh3iXhrdhbrqzbrWfkCir2n1FR9Hatsf2WHhumkRxfChrIB1hDscT197U9Xkypi1YCiLCfF5dIq7eUkN6jxTy9kApilmUwqmyaGaPyAoS3gI2X2K4YDwpy+AAv02CihzrPwYOJgeSIaORrDptAoUJgrdUHWcxkbaUZwZBi4ihlzSr365347iG6nRpU0y68eQJg65IZkJVhsHoNEoFlIzOcuGi19qT1RHIuINqCh3Y3Sz/p0d9OT4tsft5jV70uyNIM/eRMW8w02a21z0xbc9gesewCieOZH+9+BYIdQH9mg/9kmnttvPQYqFOXEHSv5ndx3vaHwmV5SuVKmyhC6AMR/LzXjKLAoSLF7MZPYNZ24aBWuXKI1PG6TwvRhesYQ176qFNt2bFjzjWifKDVZU79LlIVOmC6Rcc3nITrNgdrgANGPxtdsJbolsxii3WZ/WbbHU4OnmDuqf/NoSEJX43eNslFKLa0NbfYdMidWCvEodjTx0Kv7o0HMcNgYUE1W1Tc5raowX8kqiGqEuGXOVNGdwxnJwAunuh6LBMojzeuMQffsEwR3z0RzCDKk2mhjIyNX1ffWgLq7WsejO8cZQbaz9lSLOs20qTju8f01Y0hW0+D2IEcpy2VyvX3/pnztW+L191VTBMmtr+MTaiMDCz6BT9VdgE8hh/akD0g3Ouek6n76SN0XWSfMmR/Y4CR/CjZ7dWHe78lYeRwOjvB9FBY/yKMrYsL6b5C8J0YKFuERe7kX3Mh54dG/DkbMAJjwz7fF7Fv9UCJlAs3wkP7cxznZzHZW/ezXXHlN1ezpziE/3ZTfvrnDwFzKAgDBmMvUMUpMPqreehFmp7cX3YQWrK54UP6msfRgSMnYIR15oib/+EZ5AWlgK2HZgyzQ1mDiJZa6IjQ5kYWZYoE4j3NB02hl9aNBEt/zSpLIas4Mw0kDOLUB1aU8gOOAG2If5ZmL728wHcDHGUQlr38gME69rCtNFAZ0p/W+hBdbpRtL1/WoHtoQlkJ99cRUZghBgTyg6FIurTxURXybxC2+ft9UZsCPh3LAXlR3E3yXgeUqNzOHzGp0z9Emcgorr5+bFp8CC2FIqettaLFqxAlYv8h9cNmTjxaMRMgSAyOLyYFjuoZXimay/W8mtsWJd/WPXG+p6sX2bqMl1ReTUTbz03Uf61ipK/KYprrK+M4YvHofp4aAU6s6EjtXyQf4xBvxi1DhEaECvwujvSO8JGhjCYRznB3s/wburAUT+EtVkFHAPdesLdgZ7rDJVAg2ybCVJArGbhqZXb+RC0ao6TlH+vwIiXtJ693wqV1irQQYPK0uEmO22WLDt+y+dRDxTTg5tOg2ofXPxrULbhUQPH9VsCK6DE/6c9lsCi9Nh7TwZm9pPxSmzYQIqtBbM7LU6hiA5kxO76VspvzdhnlS3gNX5FWsF2acTyu+vq+17nWRP26FAYmi7cqZiiy8PsY/dionBbVKvmZS4MzAuYkwulfs2/7K31+AUjyRFWUh4s/80vDIzzhEujdOCHp6fgUaWgch70VRiZzzDSwlG5hK5qswTSaHqw3A2GPmMmj0e0dyJ8Rqj0m46tUeIN3Og/1HtN1BccuwvmFuB4M5GKplufE+r8z9lhP1DtDD6BvI3OV00Q5IPaP+S2OQgSPGF4fUMkDNLc7fP5BUm88Kz7v4Z9J4mg1WyMSUE9gxvqkeCGb0DGM1myOIN9TRD/HWS/ujcexlgPAKzLj4ykh//GBLUNO0j9kDOQJgdzxlpEwLkvSdbRqy+tH8PYUMUhaFMcLudcH0tlZTBSjp2d+DM/lj8SseCXJBYnqgCoQ8m7fXm6ULH6Ea4DzqTncrYDywQe4e3nlrSaIK+mR7LXFERYe09sWb4Np1O9pDumdX9ch9VR8Jk88l9au5l1+HlnbUTpdUGKRW3OQW06sJTo9D+XQnUaiqj8PdoAJ3/XsaYOvJfOqaYfItHVPgxfMPcghKt3+0iDlaq6OXDD8BCatwGRqQLcY3xZ1Mr8ZXSEuXeqfPu/9J1nK8dfr6cndLMDOEDwmLOwNI3b63XBudqzPI6jPW+viAcJTOGHQGWAd8p8aTQh3qrutOKkYRyV+9t5D/D/65Hui4WVocr3NanED9lv6QcdDtksmJrmawQxJvMADksIySwYhpooNPCllci0u4VDhrPztPwk1xLexX8I4OkP0DZW9XRh/LRG7Uln4zgOsSt2OvLSrC+RvY/xGaYWb/fJnzzIS77F9Ho8/E0+3XnfXz7G7RIewjSbnF0xUjt+x6KhTC6VrBbxLcynPJyBqdu4UPSmF1sNMOM0uJn2UpAkfsPQl9twDkA70M2XosRVgMw1ux9EP99Qd56MQgIxKXSiEFXhAihHACwEkgJfD7xv4RM/lxQTh4kXSNJ4M1WpH+D882gkUhCZph9+3RMN8v9MDwCyFc87peHbOJXpQTC5bZ7+MXIdhWGt5P0Nm3qLcOLYRtCT5UQMKZ3E4v/Et9+CnqPmip0IqK4KWszZeQ+FQysZJjs940tLyRg00S5r2slSB1pGfx6uuhBr9P0eIRuToCglCBcHfZu8z/Alpb9WSCBopdL1CVyW3cst1+5Bg+QXHkxzbP5YAYkeLwkC9mOwMf9GNkfgQ+ECprUVzwxNt0W8XT6/sMNsLm4EB1n/9XgSeJN6MM/gx8PI0AdCXh8x8oLFYOEdH5+rhzreVerkD+LWuwwDjtpHpsrheePMWatQBE+g12sKhlLI6+gcX2CWqRGB4B3aISzQF3YdqSKmz7kz649y/Lkd4sCMQrreCnvlWkCjfigPyLL1XHr8hpx5uVooYDW77z+AkOqUEAhQQexFYQeNOlOiJa8IxzWuTkEAZpoXWML0Jz4xXE8FhJivpzigboNr65OI1VRNTIC3iI1rjvm2N57aDALjgYrVSpp08HP4f34BcUnWmmh+Nd+8GQgyidPwmDCl3EZEmllKlqTEIwdPgJz5cio+7W4MflwfiDifnM9BU6mX1KX72n1H6quob9ffYQXCKWlxCvsKYSCjZm2afo89f7hHNFU9HlwfuVfHN9u7Z8NK+/BBh+/xkxtavnlCcae0MkXtWJHAPwBSEWRIieZdgJ/6gNY9s8wPkMD5oV4O50co7usGSRjtrZ4QKSk1a5p82YM3ur0a3kxBCkKyy9xGgH8o5klml8JaehAdQQbCIHJ0DJMBDNkLePZ38qpNQw5banV95EVREN4WFLrP2NEzAYteOp+cNVYQNE/uOcMg1yHsz+4hsr2+iMRc+G+Q8dfUXwj9daFcNQpodN52VUQdtrnmWLdINWUaXqkyZ1z+s0fURNl+3W47k6+5lb2VqdCnesa/0JinVOLqQ+zURcXMFkEeMRbOjoTS0vb4DNzWomktG2wxmOtOYVtVUK0TRpj/gDDHBNn8rnK4fvs/7JYAYw7iuQ0pweneUAEc9q4RiXWUUWQLNeTCha6u/OzmW+lLaJ9FB/8Buu3mC4si3Fn7RVnhgk2lFinOGYxJllsB3GbTkvAG0GM+bKgtDhE3Mo6WMmGfTGG60fNURgLx46otPNAizwuI1GI89xas3x52s2nO3VZX3wdPKZG/JmtzAvGGituv1ze1NLvmaILEnev3t7eTT07mG/6vMkitfvqLj4uAM8AEptQmfGWpJE0f4GxnnLKpsrcoEFVrVMXOqtChjObDvfnPCzn42Z0i6CL7Cgm6AkREza++z8aW5aahidnOHuP9CFR3hNPzqPRJMHHBK0WtHMVqZblmgigaSR4vs4PgO7zolEgLRVP2T+k/rnRd1n9euOFQVwLRuawpPQhlFClmT4ZtxLaXCEpCInJOO+kWLuZDSRaXVN4VgnjupN/AfA1mamjbWzpup+kDOEKRvSldsKoSb7+4C0DDwjLVTfmdkFDSaqPAbV+9QEoK7qmM2IP+arAqtZCNUqlKTjeabx7d3wF+5YsscvUrPVd6Te3wLhj8sqvmKQnNUBP9XD6KkHNKggEIqMv2erGtl0A5EGvLSxG/VDy8o2EbJelUXUcrPu06Odgm6gXgJoVZIVqMXDs44rWod7ettA55reBYa/tlPSujE+XanK+QZ9wGoNy55hKSZNwOb3bQTUg7DxV6NqyXYembpG9b+5+qX4eicr0oBelxHH7sio7xQml9CbayccwPp1edcFCk5YvQ5O1LFF0wV7XnGviFvgL/pMCrAz+H4su4woTIjTcex3d5pFcyod/lcHwrA9vTfTD6aK53zoZcvroq4DhtCfQEyuBaMQBUG1ncz0t6n5Hbj5Z8xMe+2Beh4inpVUZ0/7l8LwjAmJBWCOJX7U1jr0R5eCy0ok6ud2EC5d0eKHUV3fsZypSDnzrKLLGDXKBit1BJd7clQxHjfH7DPl/ZTs7ZpWT0r7anPLbxbfaFj0AQcpn5tv625pmzJp8/gKcTswx21D8K3arW0bKVSGeRpa+w4yOTLVih8tx30OYP3bZPbPF7na9qPJfFzrIlU2vR/wFrUgAqkOiB0KT7h43HSTxFZVVxO2EBVeNlSMnUu9lpnx+stmDDcsQKQlQfua/JfpJMqMhttlcDfM02CxwNqXQUn6xZXbgtShK3z+IoKPzw7GoOP4y6LWXx/6smFoQ5uDDKP17mUZU5mJNtSMhAhVB/WK7QwfY59EW5OU6aveIc4i76VtPcpOITkPdnjlsIy1XT+qPahaAjFmy/or87Fe9hzs5gk7PSCQEgphBvzTu25r/mhm1oT0kICe5xQRzyrwr/iOC+a5TKIA3Rb7AXLw1dVr+mCe2dMXTXo7EeIpWP1lKumC8wXsPR/mfbupbLeUh2jG3YlMkpXiKTYnavw4CrN39FDBKpXzgCFxygtVOfxnYbXWTjmUw/tXi3a96sf2rGMuprThO7qNVfeu0CZc0KwcTesLw/EphSCgI0E/xEE3Pf0RWKicZnPOqUUN/1nmD2ZAMqcqBlKGwW5ZMDVJWo5JwlnomEAtOzM86DCt3D+yRwOrORpUTVNlYSs46xOCgm1+YjxGGIHuElbPuDS3li7RCobxwAhqveZuK4wRN4iI4vh1kjdJrGetsKmBSeug7OhbzmTYdMcN6Wc3Ucjlot/D+hE3pz8W2wiVpR2tABEkcdHS6UBJ0Tx5jNVPHabxIK06srRflVnJjqhVI6jl61H1gszTkC91xl5qQ79AMHkfZhtPEG3cUyO/5/TJaUJx527pRNE4rEMo/qFcnGhAOatJ++UIbqXASrNUqg3redjp9zPxEytExsMx1+PQCxw2x/BikodVtnygDiAFAny4bCKvaSHf5uSJT0aksV1aLXw/nvUVgY+jV/zC1pfKn9lZyFSLtDRtvcInV0Cex5qClaVFsrHwFtSTglghiONlAPkaTWzPLMUjnDygFuLc3AyIsHLIDUBOQR+GRLR/z4XmIflHcDGKHAVPspb5r6EZO9zHZunlIZ6nq7pRaav61GTDqKqiGSnQWUCSZ/PwANwjZsrSGNjNljrFl+H3p480WoqsVugYjbYDyBisCGPw2PHqSmqEZRy5YGKgUg2GzWt7UXWIu+7buKs/WnmPIn4LKNFg7XMVDn0Ko+DIq/Yaq6xKNOVyvlf1yZnX87jKrm2PeZ9etNerdTciWHNSKv3PGgiLHvvb2i2Nq9pT1g0mmyzD3A+F0tJ93w7wDHmvbcTYj97w2FT+8/H+vWupMRSyLWMgAft+uWPManecSaHW2qlS9VJmb9Hc7cQE3Sq5nVdlhFmeY3Sh/Kp8MqshkoecLm0c95gc7ejKfE7mNkTF//u/5QkgfmOixZw0lxcARb1oF9JiENdtc8IRn8JgrK2PMQWdmOlSN+flrKvK7ZzduRQZjf075pX7W/LI49QEtVsH6+CwV7ZuQhu5KT//psoXS4UtszUmxWPDOpyAvQc9+yfuIO0Mb4sR+6ueCUSYdfw0SOGbTWrSkD9fUE8Gjid0ca3yKvH7PNCz19tb+u1mt0eLqBO/Sle8mVPBEaPex7y50t0Pw8m6VwOn/pAeifSDPJhlfHqhX1ZfjK0c7SOasNdILYEdou4RPB58Jx/XwoRu2twdCT1f+f3dNqVcRUjYy/oBy7Zs/D6hqmiDKAF3XdFvxVtUSYU5gtyyZjk/co3eglUM7VGFv8mee7LUL0Hs2LcAo8EmWwGn9LK/+IEYQmfpa1slwvR+F1KilK+IxLh77EdnUmqM7JP8hxfHdXBOUhTgFQnRvPOnXz5CRoPcyOV+SG3+DrEc3l1Jg0hDM7X/i85UI0ViZqzLIeEOUTadWSwZACOpwYrRcdMnZER5YCmnU2RUtqjQ5ULtM4Grvs7SzG5WL13S01EPk9n/LYnLa7dZEJKKTCorhmARDyR10DM+UcnZXXYyvT4MC2uTMGeDOcEVV4UytOPBLt4tNlqz7r0JM76GIS6ffEYnZveMKfLabzg9AihRGQBLTu+NsrIPfljXj13aWO7AS3UATVgyhXOBKhyo4Sj/ewriumbWdiy2L3RPl9Ux01q2lCxDeakKbjQHi0vJnBcXLm62Bh5R5jSQCmLN5UUC2ejGEz3ZPXgH0i4ouBR3MR0WGmQJaJN0AHWdKCgNVDFeMFoifXZ1Z2WvS3cvuO1WvsGHR6iOQ2+tC1ezex8mZRas0MyOIlYIYchRyeEuIkVeMTGZBjIua45xadWkQ/aD+UukTtxloBU1bpsM7WkJiS2t25Rsg8p3N03Z4IAmRycJoJYEQa9dlsaW2P8pIMYuE61kpomZXrHlrJXg05D/47uhvs8nyvl4H5v6tlJ8C+76+8ZFwXfxqDug9Z1euBGObvOacPNe6IDU0qHGuU2ICz8qYCGh1BuYhn+PSlhOpzJjtK98JM2ORM3A1SAR4ZMqAaCcho/LXpxordp9gXoOZJA2VmEFMAUpnqwXxKE4//S6KJ6SXObeOWtqDfV1O6n2XvDZzapKRZeezAAFeYVJ3U+0JbN3NNVibragrriybkVo32ovPmk1XQq0Xz3IiJl7UsESk3ZjrpIhH372h8Ws7dy6m+qKXdjlH+xWLkUcVFUj6J1s/DVcWt7tKcOpanLhuzIjpTVD71selLlsZWFygK8RaKgLXd7xrXamEdRDD9kJ+JQmCazd324nv/hXYoBj1IKC7FnvVPCodWArnXJIs9cz6TGr6wjxkUqFYaZVPai5eSLi0HZDL/6fFMhR+78tPgVX71PJK0Row66v8eFGwE2sh6wh800/rw7D+19BoZF7x6Gi/r1qwM2+3uvcTHoMyV/aVLhtfVfoqcCtzutetVxbZelIVz8JJzre6pqY29HTp2kDFsTuBT2pcqgi/o4rSZyahyRhEJwfB9HDIS9HwkquaQeFZy3xc9a5pquJqK5c4A3YhhzeXnSluj9Z2sxNwl/P3m9iSWJEx5glk+zovmouJ5HhIgCczdkbODhE/n10V3T34vrBoYlo522471tLPIqY3+xh2z3tr2UzRwxo5as8DCvgOhzn0T3VuukGcrrpnAIBMqoF7zV+Qh/YQpZhMDlju3//L2OpDQMzIZ4xBDSTMXS2z3B5MwIQfc8ui2BHOd1hTQA9Y90MIIE9Rrwq5kI0qFWxuuiH0NMDDXoCRlCuEWNqF6dvK2GbNSeQZKNlLrCrk3+va/0Aj9LRXyOk4Ecbbc+HQAORHnOy/wKZ/hL1iDZYKaZum4bTTXetHOOvsGOvz5XXImCtWWo2kSgR7gLYVHYGGsehbckIjvTIv1ljHrVvIa21T6mWkDpDxT4QoK+Uzw7KBKbMsT7kLu3pKOPzqHQD3d97zxAT/AJK46KxIuFLD1FvRHsYKqo8rHE0e9A0sqK3guMlQC5WWOswJDPTb0qtV1a2H5xkDYal5ePAf29zv570IJmWEk7eGEU3ISbvyCDIumkgwRAMnSS42gPug6COIJF9yQKSIzfzOKzWseHzTWToiwGdf0PgZm/WP4ILNNGbQaBbWM17JmWc/Z4kLZ+0cnuCxXtJUnjeWLzn3BaI+G9fL8lVGI+tnsSaDP4UteJOiAFdZtCL/tTDVWi40dU/QX0l8WLR4TX2jYDWWcGKrf/dbZ/t24F5ms4oehXHU6gKf8CHGR+QyQjl/o/Xdle1b8v3kwsp2QVW5S61Feq1WaCKC2GQDk75VH/joJQTsA/fGQe+IJTHrSqNvIV5Y9Z8IEdYsQvjWEUHfepWpIezxaTrgj3YSsX/zeQFHvnL16n+s389j3r4mCl8cLHLSFIFUOqvBVtmRlmwGMJUcqghPokq69Gc3j0diXiuT/6KeCJ9/7y/QCw5usDBxgEAnTGLB09gSElnOiW5UPx9pR0GBr0k0hrWHb+T3++TlA/GCnlaAGi2PXtVHt0d+qSpmCZhL5Rlf9vSXSVwmFuHgar+Af2Rxjm1BHWSw98jdMLYSA278CxMisHpY+ABCmGtzUeOX9dcizbdiBrwrMdT89tCDx9kVby2vUs1UNhKrjvMM30YYbkKQxshEwHX2gSMSPHwaL+dnW3Puwu8tfAkZsuWMICfInC+H82lNqAX7PEdBcFoIkjzKgzkn3ecL5PUedxlpUAP7KvTFGc0v2mppeVZaMxDuVp/TpZ9ePvN7AzYsPKBQ6GvWdbhAoT+82JiwDDTNsxDfZPmZUOZnBB07gK1PVLZJfbRid4Sv9L39+uQkEMIEXEXGW+61rktSWvGRjOKNaFvoAAAAA==";

const RUN = 1260; // pixels from one dip in the price to the next
const PACE = 84; // pixels the water moves in a second
const LOOP = RUN / PACE;
const STRIKE = 9; // second of the loop in which the dip reaches the beak
const REST = 4.5; // seconds the water holds still while the heron enjoys its catch
const WHOLE = LOOP + REST + 0.25;

const SCENE = `#version 300 es
precision highp float;
uniform vec2 uSize;uniform float uDpr,uCell,uTime,uShift,uDip,uSplash,uPointerOn;uniform vec3 uPose,uBird,uSun,uWater,uC[5];uniform vec2 uPointer,uHit;uniform sampler2D uHeron;out vec4 o;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// The surface of the water is the price. The same sum is in level() below.
float level(float x){float X=x+uShift,d=mod(X-uDip+630.,1260.)-630.,b=exp(-d*d/5200.),w=.5*sin(X*.0113+1.3)+.3*sin(X*.0231+.4)+.2*sin(X*.041);return uWater.x+uWater.y*w*(1.-b)-uWater.z*b;}
vec3 bird(vec2 p){
  vec2 q=vec2((p.x-uBird.x)/(uBird.z*.7778)+.6143,(p.y-uBird.y)/uBird.z+.0111);
  if(q.x<.004||q.x>.996||q.y<.004||q.y>.996)return vec3(0.);
  float l=log2(max(1.,uCell*270./uBird.z));
  return mix(textureLod(uHeron,vec2((uPose.x+q.x)/3.,q.y),l).rgb,textureLod(uHeron,vec2((uPose.y+q.x)/3.,q.y),l).rgb,uPose.z);
}
void main(){
  vec2 px=gl_FragCoord.xy/uDpr,c=(floor(px/uCell)+.5)*uCell,u=(px-c)/uCell;float d=length(u),aa=.75/(uCell*uDpr);
  #define DOT(r) smoothstep((r)+aa,(r)-aa,d)
  vec3 col=uC[0];
  // The sun is a disc that thins out towards the water.
  vec2 s=c-uSun.xy;float in_=step(length(s),uSun.z),fall=smoothstep(-uSun.z,uSun.z*.75,s.y);
  col=mix(col,uC[4],in_*DOT(mix(.12,.53,fall)));
  float top=level(c.x),deep=top-c.y,wet=step(0.,deep);
  if(wet>.5){
    float ring=0.,r1=length((c-vec2(uBird.x,top-14.))*vec2(1.,3.2));ring+=sin(r1*.11-uTime*2.4)*exp(-r1*.011);
    float r2=length((c-uHit)*vec2(1.,2.6)),front=uSplash*330.;ring+=1.7*sin((r2-front)*.12)*exp(-pow((r2-front)/60.,2.))*step(.001,uSplash)*(1.-smoothstep(.6,1.5,uSplash));
    float r3=length((c-uPointer)*vec2(1.,2.4));ring+=uPointerOn*sin(r3*.14-uTime*5.)*exp(-r3*.022);
    float band=n(vec2((c.x+uShift)*.009,c.y*.085+uTime*.25)),glint=smoothstep(.70,.80,band+ring*.16)*smoothstep(4.,40.,deep);
    float size=mix(.33,.60,smoothstep(0.,uWater.x*.75,deep))+ring*.09;
    vec3 ink=uC[1];
    // The heron stands in its own reflection.
    float lift=2.*level(uBird.x)-c.y;vec3 m=bird(vec2(c.x+sin(c.y*.16+uTime*1.6)*5.,lift));
    float shade=step(.5,m.y)*step(.42,m.x+.22*band)*smoothstep(uWater.x*1.15,0.,deep);
    ink=mix(ink,uC[2],shade);
    size=mix(size,.50,shade);
    col=mix(col,ink,DOT(size));
    col=mix(col,uC[3],glint*(1.-shade)*DOT(.30));
    // The first row of the surface is drawn in white: this is the line of the chart.
    col=mix(col,uC[3],step(deep,uCell*1.02)*DOT(.44));
  }
  vec3 b=bird(c);
  float body=smoothstep(.34,.62,b.y);
  // Below the surface only the legs show, thin and dark.
  float show=mix(1.,step(.45,b.x)*.9,wet);
  float fish=smoothstep(.3,.5,b.z);
  col=mix(col,mix(uC[3],uC[4],fish),step(.02,body)*(1.-wet)*DOT(.56*sqrt(body)));
  col=mix(col,uC[2],show*step(.10,b.x)*DOT(sqrt(clamp(b.x*1.06-.04,0.,1.))*mix(.60,.36,fish)*mix(1.,.86,wet)));
  // Drops thrown up by the strike.
  if(uSplash>.001&&uSplash<1.2){vec2 v=c-uHit;for(int i=0;i<14;i++){float a=float(i),e=h(vec2(a,3.)),g=h(vec2(a,9.));vec2 p=vec2((e-.5)*330.*uSplash,(120.+250.*g)*uSplash-420.*uSplash*uSplash);if(length(v-p)<uCell*.62&&wet<.5)col=mix(col,uC[1],DOT(.46));}}
  o=vec4(col,1.);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** The first link of the chain: what the shader calls level(), so the labels can sit on the water. */
const level = (x: number, shift: number, dip: number, [mean, swing, drop]: number[]) => {
  const X = x + shift, d = ((((X - dip + RUN / 2) % RUN) + RUN) % RUN) - RUN / 2, b = Math.exp((-d * d) / 5200);
  return mean + swing * (0.5 * Math.sin(X * 0.0113 + 1.3) + 0.3 * Math.sin(X * 0.0231 + 0.4) + 0.2 * Math.sin(X * 0.041)) * (1 - b) - drop * b;
};

/** Seconds of travel at a time in the loop: steady, a stop at the catch, then off again. */
const travel = (t: number) => {
  const p = t % WHOLE, u = p - STRIKE - REST;
  return Math.floor(t / WHOLE) * LOOP + (p < STRIKE ? p : u < 0 ? STRIKE + 0.25 * (1 - Math.exp((STRIKE - p) * 4)) : STRIKE + 0.25 + (u < 1 ? (u * u) / 2 : u - 0.5));
};

type Now = { x: number; y: number; price: number; caught: boolean; shift: number };

/** Draws the scene and reports where the price is. It rests off screen and holds one frame when reduced motion is on. */
function runHeron(host: HTMLElement, canvas: HTMLCanvasElement, look: () => string[], start: { at: number }, tell: (now: Now) => void) {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prog: WebGLProgram | null = null, ready = false, raf = 0, last = 0, seen = false, time = start.at, wet = 0;
  const aim = { x: -999, y: -999, on: 0 };
  let at: Record<string, WebGLUniformLocation | null> = {};

  const build = () => {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}"],
      [gl.FRAGMENT_SHADER, SCENE],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Heron hero:", gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    gl.useProgram(p);
    prog = p;
    at = {};
    const img = new Image();
    img.onload = () => {
      if (prog !== p || gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
      ready = true;
      poke();
    };
    img.src = HERON;
  };
  const poke = () => {
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const set = (name: string, ...v: number[]) => {
    const l = (at[name] ??= gl.getUniformLocation(prog!, name));
    if (v.length === 1) gl.uniform1f(l, v[0]);
    else if (v.length === 2) gl.uniform2fv(l, v);
    else gl.uniform3fv(l, v);
  };
  const ease = (a: number, b: number, t: number) => {
    const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  function tick(now: number) {
    raf = 0;
    if (!gl || !prog || gl.isContextLost()) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (start.at >= 0) {
      time = start.at;
      start.at = -1;
    }
    time = still.matches ? STRIKE + 2.2 : time + dt;
    wet += (aim.on - wet) * 0.08;
    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), wide = W >= 768;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    // Everything is measured in CSS pixels from the bottom left corner.
    const size = wide ? Math.min(H * 0.86, W * 0.54, 860) : Math.min(400, W * 1.02);
    const foot = wide ? W * 0.835 : W * 0.70, ground = wide ? 34 : 24;
    const water = wide ? [Math.max(150, H * 0.2), 40, 76] : [104, 20, 48];
    const beak = foot - 0.6 * size * 0.7778, shift = travel(time) * PACE, dip = beak + STRIKE * PACE;
    const p = time % WHOLE, hit = p - STRIKE;
    const pose = hit < 0 || hit > 5 ? [0, 0, 0] : hit > 4.2 ? [2, 0, ease(4.2, 4.6, hit)] : hit < 0.42 ? [0, 1, ease(0, 0.13, hit)] : [1, 2, ease(0.42, 0.68, hit)];
    const y = level(beak, shift, dip, water), caught = hit > 0.5 && hit < 4.4;

    set("uSize", W, H);
    set("uDpr", dpr);
    set("uCell", wide ? Math.max(6.5, Math.min(9, W / 178)) : 5);
    set("uTime", time);
    set("uShift", shift);
    set("uDip", dip);
    set("uPose", pose[0], pose[1], pose[2]);
    set("uBird", foot, ground, size);
    set("uSun", wide ? W * 0.80 : W * 0.66, wide ? H * 0.56 : water[0] + 150, wide ? Math.min(H * 0.27, W * 0.17) : W * 0.27);
    set("uWater", water[0], water[1], water[2]);
    set("uHit", beak, water[0] - water[2]);
    set("uSplash", hit > 0.08 ? hit - 0.08 : 0);
    set("uPointer", aim.x, aim.y);
    set("uPointerOn", wet);
    gl.uniform3fv((at["uC"] ??= gl.getUniformLocation(prog, "uC")), look().flatMap(rgb));
    if (ready) {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = "1";
      const low = water[0] - water[2], high = water[0] + water[1];
      tell({ x: beak, y: caught ? low : y, price: caught ? 0 : Math.max(0.01, Math.min(1, (y - low) / (high - low))), caught, shift });
    }
    if (seen && !still.matches && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const move = (e: PointerEvent) => {
    const b = host.getBoundingClientRect(), k = host.clientWidth / b.width;
    Object.assign(aim, { x: (e.clientX - b.left) * k, y: (b.bottom - e.clientY) * k, on: 1 });
  };
  const leave = () => void (aim.on = 0);
  const lost = (e: Event) => {
    e.preventDefault();
    prog = null;
    ready = false;
  };
  const back = () => {
    build();
    poke();
  };
  build();
  const ro = new ResizeObserver(poke);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    poke();
  });
  ro.observe(host);
  io.observe(host);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", poke);
  canvas.addEventListener("redraw", poke);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    cancelAnimationFrame(raf);
    prog = null;
    ro.disconnect();
    io.disconnect();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    document.removeEventListener("visibilitychange", poke);
    canvas.removeEventListener("redraw", poke);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
  };
}

/**
 * A heron, printed in dots, waits in water that is really a price chart. When the price dips under its beak it strikes,
 * and the label shows what it caught. Choose a place and the chart changes with it.
 */
export function HeronHero({
  brand = "Stillwater",
  links = [{ label: "How it works", href: "#" }, { label: "Routes", href: "#" }, { label: "Pricing", href: "#" }],
  title = "Good fares come to those who wait",
  text = "Stillwater stands in the cold and watches your flight. The moment the price dips, you hear from us. Once.",
  places = PLACES,
  currency = "€",
  months = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  action = "Start waiting",
  look = "marigold",
  colors,
  onSubmit,
  className,
}: {
  brand?: string;
  links?: Link[];
  title?: string;
  text?: string;
  /** Where people can fly, with the lowest and highest price the chart swings between. */
  places?: Place[];
  currency?: string;
  months?: string[];
  action?: string;
  look?: keyof typeof LOOKS;
  /** Paper, water, ink, highlight and sun. Use it to match your brand. */
  colors?: string[];
  onSubmit?: (email: string, place: string) => void;
  className?: string;
}) {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const sum = useRef<HTMLSpanElement>(null);
  const say = useRef<HTMLSpanElement>(null);
  const axis = useRef<HTMLDivElement>(null);
  const start = useRef({ at: STRIKE - 5 });
  const id = useId();
  const [pick, setPick] = useState(0);
  const [sent, setSent] = useState("");
  const place = places[pick] ?? places[0];
  const ink = colors?.length === 5 ? colors : LOOKS[look] ?? LOOKS.marigold;
  const live = useRef({ ink, place });

  useEffect(() => {
    live.current = { ink, place };
    canvas.current?.dispatchEvent(new Event("redraw"));
  });

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    let state = "", count = 0;
    return runHeron(host.current, canvas.current, () => live.current.ink, start.current, ({ x, y, price, caught, shift }) => {
      const { place: p } = live.current;
      if (tag.current) {
        tag.current.style.transform = `translate(${x}px, ${-y}px)`;
        tag.current.style.opacity = "1";
      }
      if (axis.current) axis.current.style.transform = `translateX(${-(shift % (RUN * 2))}px)`;
      const next = `${caught}${p.name}`;
      // The figure changes a few times a second, so it can be read.
      if (next === state && count++ % 9) return;
      state = next;
      if (sum.current) sum.current.textContent = String(Math.round(p.low + (p.high - p.low) * price));
      if (say.current) say.current.textContent = caught ? `Lowest since ${p.since}` : `${p.name}, now`;
      tag.current?.toggleAttribute("data-caught", caught);
    });
  }, []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    setSent(email);
    onSubmit?.(email, place.name);
  };
  const ring = "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";

  return (
    <section
      ref={host}
      className={cn("@container relative isolate w-full overflow-hidden bg-(--paper) text-(--ink)", className)}
      style={{ "--paper": ink[0], "--water": ink[1], "--ink": ink[2], "--light": ink[3], "--sun": ink[4] } as React.CSSProperties}
    >
      {/* A plain sun and sea, for browsers that cannot draw the scene. The canvas covers them. */}
      <div aria-hidden className="absolute bottom-24 right-[8%] -z-20 aspect-square w-[54%] rounded-full bg-(--sun) @3xl:w-[30%]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-20 h-28 border-t-8 border-(--light) bg-(--water) @3xl:h-44" />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-500" />

      {/* The months run along the bed of the river and move with the water. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-8 overflow-hidden">
        <div ref={axis} className="absolute bottom-2 left-0 flex">
          {[...months, ...months, ...months].map((m, i) => (
            <span key={i} className="w-[315px] shrink-0 text-xs font-medium"><span className="rounded-full bg-(--water) px-2.5 py-1 text-(--light)">{m}</span></span>
          ))}
        </div>
      </div>

      {/* The price, pinned to the point of water the heron is watching. */}
      <div ref={tag} aria-hidden className="group/tag pointer-events-none absolute bottom-0 left-0 opacity-0">
        <span className="absolute -left-2 -top-2 size-4 rounded-full border-[3px] border-(--ink) bg-(--light) group-data-caught/tag:bg-(--sun)" />
        <span className="absolute bottom-5 right-3 block w-max rounded-lg rounded-br-none @max-3xl:left-3 @max-3xl:right-auto @max-3xl:rounded-bl-none @max-3xl:rounded-br-lg bg-(--ink) px-3.5 py-2.5 text-(--light) @max-3xl:px-3 @max-3xl:py-2">
          <span className="block text-2xl font-semibold leading-none tabular-nums tracking-tight transition-colors group-data-caught/tag:text-(--paper) @max-3xl:text-xl">{currency}<span ref={sum}>{place.high}</span></span>
          <span ref={say} className="mt-1.5 block text-xs opacity-80">{place.name}, now</span>
        </span>
      </div>

      <header className="relative flex items-center justify-between px-5 pt-5 @3xl:px-[4cqw] @3xl:pt-7">
        <a href="#" className={cn("flex items-center gap-2.5 rounded-sm text-lg font-semibold tracking-tight", ring)}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-6"><path d="M3 8.5 13 6a4 4 0 0 1 4 4c0 3-3 3.5-3 6.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><path d="M2 20.5h20" stroke="var(--water)" strokeWidth="3" strokeLinecap="round" /></svg>
          {brand}
        </a>
        <nav aria-label="Main" className="hidden gap-8 text-[0.9375rem] font-medium @3xl:flex">
          {links.map((l) => <a key={l.label} href={l.href} className={cn("rounded-sm underline-offset-4 hover:underline", ring)}>{l.label}</a>)}
        </nav>
      </header>

      <div className="relative px-5 pb-[27rem] pt-12 @3xl:min-h-[min(100svh-4.5rem,54cqw)] @3xl:px-[4cqw] @3xl:pb-[13.5rem] @3xl:pt-[4.6cqw]">
        <h1 className="max-w-[12ch] text-balance -ml-[0.03em] text-[3.25rem] font-semibold leading-[0.94] tracking-[-0.04em] @3xl:max-w-[15.5ch] @3xl:text-[min(6.1cqw,6.5rem)]">{title}</h1>
        <p className="mt-5 max-w-[36ch] text-pretty text-lg leading-snug @3xl:mt-6 @3xl:text-xl @3xl:leading-snug">{text}</p>

        <form onSubmit={submit} className="mt-7 w-full max-w-[29rem] @3xl:mt-8">
          <fieldset>
            <legend className="text-sm font-medium">Where to?</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {places.map((p, i) => (
                <label key={p.name} className="cursor-pointer rounded-full border-[1.5px] border-(--ink) px-3.5 py-1.5 text-[0.9375rem] font-medium transition-colors hover:bg-(--ink)/10 has-checked:bg-(--ink) has-checked:text-(--light) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--ink)">
                  <input
                    type="radio"
                    name="place"
                    value={p.name}
                    checked={i === pick}
                    onChange={() => {
                      setPick(i);
                      setSent("");
                      // Show the heron at work for the new place straight away.
                      start.current.at = STRIKE - 1.4;
                    }}
                    className="sr-only"
                  />
                  {p.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4">
            <label htmlFor={`${id}e`} className="sr-only">Email</label>
            <div className="flex rounded-xl bg-(--light) p-1.5 ring-[1.5px] ring-(--ink) focus-within:ring-[3px]">
              <input id={`${id}e`} name="email" type="email" required autoComplete="email" enterKeyHint="done" placeholder="you@example.com" className="min-w-0 flex-1 bg-transparent px-3 text-base text-(--ink) outline-none placeholder:text-(--ink)/60" />
              <button type="submit" className="shrink-0 cursor-pointer rounded-lg bg-(--ink) px-5 py-3 text-base font-semibold text-(--light) transition-[background-color,scale] hover:bg-(--water) active:scale-[0.98]">{action}</button>
            </div>
            <p role="status" className="mt-3 min-h-5 text-sm font-medium">{sent && `Standing by. We write to ${sent} when ${place.name} dips.`}</p>
          </div>
        </form>
      </div>
    </section>
  );
}
