import type { Schema, Struct } from '@strapi/strapi';

export interface PostSection extends Struct.ComponentSchema {
  collectionName: 'components_post_sections';
  info: {
    description: 'A titled section of a journal post; titles build the "In this piece" contents.';
    displayName: 'Section';
    icon: 'layer';
  };
  attributes: {
    body: Schema.Attribute.Blocks;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ServiceChecklistArea extends Struct.ComponentSchema {
  collectionName: 'components_service_checklist_areas';
  info: {
    description: 'A part of the house the round covers and how many points are checked there.';
    displayName: 'Checklist area';
    icon: 'bulletList';
  };
  attributes: {
    name: Schema.Attribute.String & Schema.Attribute.Required;
    points: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<0>;
  };
}

export interface ServiceStat extends Struct.ComponentSchema {
  collectionName: 'components_service_stats';
  info: {
    description: 'A key figure on a service card (value + label).';
    displayName: 'Stat';
    icon: 'chartBubble';
  };
  attributes: {
    label: Schema.Attribute.String;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface TeamQuestion extends Struct.ComponentSchema {
  collectionName: 'components_team_questions';
  info: {
    description: 'A question and answer on a specialist page.';
    displayName: 'Question';
    icon: 'message';
  };
  attributes: {
    answer: Schema.Attribute.Blocks;
    question: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'post.section': PostSection;
      'service.checklist-area': ServiceChecklistArea;
      'service.stat': ServiceStat;
      'team.question': TeamQuestion;
    }
  }
}
