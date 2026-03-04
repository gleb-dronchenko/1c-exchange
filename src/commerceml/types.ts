/**
 * CommerceML 2 types for catalog, offers, and orders.
 * Names follow Russian element names from the standard (urn:1C.ru:commerceml_2*).
 */

/** Address field */
export interface AddressField {
  Тип: string;
  Значение: string;
}

/** Address representation */
export interface OrderAddress {
  Представление?: string;
  АдресноеПоле?: AddressField[];
}

/** Contragent (counterparty) in an order */
export interface OrderContragent {
  Ид: string;
  Наименование: string;
  Роль: string;
  ПолноеНаименование?: string;
  Фамилия?: string;
  Имя?: string;
  АдресРегистрации?: OrderAddress;
  Контакты?: { Контакт: { Тип: string; Значение: string }[] };
  Представление?: string;
}

/** Order item (product line in document) */
export interface OrderItem {
  Ид: string;
  Наименование: string;
  Количество: number;
  ЦенаЗаЕдиницу: number;
  Сумма: number;
  Единица?: string;
  ЗначенияРеквизитов?: { ЗначениеРеквизита: { Наименование: string; Значение: string }[] };
}

/** Order document for CommerceML */
export interface CommerceMLOrder {
  Ид: string;
  Номер: string;
  Дата: string;
  ХозОперация: string;
  Роль: string;
  Валюта: string;
  Курс: number;
  Сумма: number;
  Контрагенты: { Контрагент: OrderContragent[] };
  Товары: { Товар: OrderItem[] };
  ЗначенияРеквизитов?: { ЗначениеРеквизита: { Наименование: string; Значение: string }[] };
  Время?: string;
  Комментарий?: string;
}

/** Catalog product from import.xml */
export interface CatalogProduct {
  Ид: string;
  Артикул?: string;
  Код?: string;
  Наименование: string;
  БазоваяЕдиница?: { Код: string; НаименованиеПолное: string; МеждународноеСокращение: string };
  Группы?: { Ид: string | string[] };
  Категория?: string;
  Описание?: string;
  /** Path(s) to image file(s) from XML element Картинка (tag value). Match with pathInArchive in ZIP. */
  Картинка?: string[];
  Страна?: string;
  СтавкиНалогов?: { СтавкаНалога: { Наименование: string; Ставка: number }[] };
  ЗначенияРеквизитов?: { ЗначениеРеквизита: { Наименование: string; Значение: string }[] };
}

/** Catalog group */
export interface CatalogGroup {
  Ид: string;
  Наименование: string;
  Группы?: { Группа: CatalogGroup[] };
}

/** Classifier from import.xml */
export interface Classifier {
  Ид: string;
  Наименование?: string;
  Владелец?: unknown;
  Группы?: { Группа: CatalogGroup[] };
  Категории?: unknown;
  ЕдиницыИзмерения?: unknown;
}

/** Catalog with products */
export interface Catalog {
  Ид: string;
  ИдКлассификатора?: string;
  Наименование?: string;
  СодержитТолькоИзменения?: string;
  Товары?: { Товар: CatalogProduct[] };
}

/** Commercial information root for catalog/import */
export interface CommercialInfoCatalog {
  ВерсияСхемы?: string;
  ДатаФормирования?: string;
  Классификатор?: Classifier;
  Каталог?: Catalog | Catalog[];
}

/** Offer from offers.xml */
export interface Offer {
  Ид: string;
  ИдТовара?: string;
  Количество?: number;
  Цена?: number;
  ЦенаЗаЕдиницу?: number;
  Склад?: { Ид: string; Количество: number }[];
  /** Path(s) to image file(s) from XML element Картинка (Предложение extends Товар). Match with pathInArchive in ZIP. */
  Картинка?: string[];
  ЗначенияРеквизитов?: { ЗначениеРеквизита: { Наименование: string; Значение: string }[] };
}

/** Package of offers */
export interface OffersPackage {
  Ид?: string;
  ИдКаталога?: string;
  Наименование?: string;
  Владелец?: unknown;
  Предложения?: { Предложение: Offer | Offer[] };
}

/** Commercial information root for offers */
export interface CommercialInfoOffers {
  ВерсияСхемы?: string;
  ДатаФормирования?: string;
  ПакетПредложений?: OffersPackage | OffersPackage[];
}
